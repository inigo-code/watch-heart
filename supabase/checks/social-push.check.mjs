// Runs social-push.sql on PGlite (Postgres in Node) after the friend and entry-social SQL, with stand-ins for
// Supabase's auth, Realtime (realtime.send) and pg_net (net.http_post) that record what they're asked to send,
// and checks who is told what. Run it like entry-social.check.mjs, from a scratch folder:
//   npm i @electric-sql/pglite@0.3.15   (in that folder), then
//   node <that folder>/social-push.check.mjs "<path to Watch Heart>"   with this file copied there.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const dir = process.argv[2];
const db = new PGlite();
const read = (f) =>
  readFileSync(`${dir}/supabase/${f}`, 'utf8')
    .replace(/create extension if not exists pgcrypto with schema extensions;/g, '')
    .replace(/create extension if not exists pg_net with schema extensions;/g, '');

await db.exec(`
  create role authenticated; create role anon; create publication supabase_realtime;
  create schema auth; create schema extensions; create schema storage;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (bucket_id text, name text);
  create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;

  create schema realtime;
  create table realtime.messages (topic text, extension text, payload jsonb);
  alter table realtime.messages enable row level security;
  create function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic', true) $$;
  create table realtime.sent (payload jsonb, event text, topic text, private boolean);
  create function realtime.send(payload jsonb, event text, topic text, private boolean) returns void language sql as
    $$ insert into realtime.sent values (payload, event, topic, private) $$;

  create schema net;
  create table net.posted (url text, body jsonb, headers jsonb);
  create function net.http_post(url text, body jsonb, headers jsonb) returns bigint language sql as
    $$ insert into net.posted values (url, body, headers); select 1::bigint $$;
`);
for (const f of ['schema.sql', 'people.sql', 'friends-safety.sql', 'entry-social.sql', 'entry-reactions.sql', 'social-push.sql']) {
  try {
    await db.exec(read(f));
  } catch (e) {
    console.error('FAILED loading', f, e.message);
    process.exit(1);
  }
}
// Twice: it must be safe to run again.
await db.exec(read('social-push.sql'));

const id = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const [A, B, C, D] = [1, 2, 3, 4].map(id);
await db.exec(`insert into auth.users values ('${A}'),('${B}'),('${C}'),('${D}');`);
await db.exec(`
  insert into public.profiles (user_id, data, photo_path, modified_at) values
    ('${A}', '{"name":"Asha"}', null, 1), ('${B}', '{"name":"Bosco"}', null, 1),
    ('${C}', '{"name":"Chitra"}', null, 1), ('${D}', '{"name":"Dev"}', null, 1);
  insert into public.friendships values ('${A}','${B}'),('${B}','${A}'),('${A}','${C}'),('${C}','${A}'),('${B}','${D}'),('${D}','${B}');
  insert into public.entries (user_id, id, data, modified_at) values
    ('${A}', 'e1', '{"id":"e1","title":"Past Lives"}', 1),
    ('${A}', 'e3', '{"id":"e3"}', 1);
`);

const as = async (who) => db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [who ?? '']);
const q = async (sql, args = []) => (await db.query(sql, args)).rows;
const clear = () => db.exec('delete from realtime.sent; delete from net.posted;');
const told = async () => (await q(`select topic, payload ->> 'kind' kind from realtime.sent order by topic`)).map((r) => `${r.topic.slice(-1)}:${r.kind}`);
const pushes = async () => (await q(`select m from net.posted, jsonb_array_elements(body) m`)).map((r) => r.m);
let n = 0;
const ok = (name) => console.log(`ok ${++n} ${name}`);

// Push addresses
const tok = (who) => `ExponentPushToken[${who}]`;
for (const who of [A, B, C]) {
  await as(who);
  await q(`select public.save_push_token($1)`, [tok(who)]);
}
await as(B);
await q(`select public.save_push_token($1)`, ['not a token']);
assert.equal((await q(`select count(*)::int c from public.push_tokens`))[0].c, 3);
ok('each phone saves its address; anything that isn’t an Expo address is ignored');
await as(D);
await q(`select public.drop_push_token($1)`, [tok(A)]);
assert.equal((await q(`select count(*)::int c from public.push_tokens`))[0].c, 3);
ok('no one can drop someone else’s address');
await as(null);
await q(`select public.save_push_token($1)`, [tok('x')]);
assert.equal((await q(`select count(*)::int c from public.push_tokens`))[0].c, 3);
ok('signed out, nothing is saved');

// Likes
await clear();
await as(B);
await q(`select public.like_entry($1, 'e1', true)`, [A]);
assert.deepEqual(await told(), ['1:like']);
let p = await pushes();
assert.equal(p.length, 1);
assert.deepEqual(
  { to: p[0].to, title: p[0].title, body: p[0].body, url: p[0].data.url, channel: p[0].channelId },
  { to: tok(A), title: 'Bosco liked your entry', body: 'Past Lives', url: '/entry/e1', channel: 'friends' },
);
ok('a like tells the owner at once, on their channel and their phone');
await clear();
await q(`update public.entry_likes set emoji = '🔥' where user_id = $1`, [B]);
assert.deepEqual(await told(), []);
ok('changing the emoji on an old like isn’t news again');
await q(`delete from public.entry_likes`);
await clear();
await q(`insert into public.entry_likes (owner_id, entry_id, user_id, emoji) values ($1, 'e3', $2, '😂')`, [A, B]);
p = await pushes();
assert.equal(p[0].title, 'Bosco reacted 😂 to your entry');
assert.equal(p[0].body, 'your entry');
ok('a reaction names its emoji; an entry without a title is "your entry"');

// Comments
await clear();
await as(B);
await q(`select public.add_comment($1, 'e1', 'So good')`, [A]);
assert.deepEqual(await told(), ['1:comment']);
assert.equal((await pushes())[0].title, 'Bosco commented on Past Lives');
ok('a comment tells the owner');

await clear();
await as(C);
await q(`select public.add_comment($1, 'e1', $2)`, [A, 'word '.repeat(60)]);
assert.deepEqual(await told(), ['1:comment', '2:also']);
p = await pushes();
const toB = p.find((m) => m.to === tok(B));
assert.equal(toB.title, 'Chitra also commented on Past Lives');
assert.equal(toB.data.url, `/friend-entry/e1?owner=${A}`);
assert.ok(toB.body.length <= 141 && toB.body.endsWith('…'));
ok('a later comment tells the owner and earlier commenters, cut to fit, opening the friend’s entry');

await clear();
await as(A);
await q(`select public.add_comment($1, 'e1', 'Thank you both')`, [A]);
assert.deepEqual(await told(), ['2:reply', '3:reply']);
assert.equal((await pushes())[0].title, 'Asha replied on Past Lives');
ok('the owner’s reply tells everyone who commented, not the owner');

// Who isn't told
await db.exec(`insert into public.friend_blocks (blocker_id, blocked_id) values ('${C}', '${B}')`);
await clear();
await as(B);
await q(`select public.add_comment($1, 'e1', 'One more')`, [A]);
assert.deepEqual(await told(), ['1:comment']);
ok('someone who blocked the commenter isn’t told');
await db.exec(`delete from public.friend_blocks`);

await db.exec(`update public.profiles set data = '{"name":"Asha","sharing":{"diary":false}}', modified_at = 2 where user_id = '${A}'`);
await clear();
await as(A);
await q(`insert into public.entry_comments (owner_id, entry_id, author_id, body) values ($1, 'e1', $1, 'Quiet now')`, [A]);
assert.deepEqual(await told(), []);
ok('once the owner stops sharing their diary, friends aren’t told about it');
await db.exec(`update public.profiles set data = '{"name":"Asha"}', modified_at = 3 where user_id = '${A}'`);

await db.exec(`update public.push_tokens set updated_at = now() - interval '61 days' where user_id = '${A}'`);
await clear();
await as(B);
await q(`select public.add_comment($1, 'e1', 'Still here')`, [A]);
assert.deepEqual(await told(), ['1:comment', '3:also']);
assert.deepEqual((await pushes()).map((m) => m.to), [tok(C)]);
ok('a phone not seen for 60 days gets no push; the channel still hears');

// Never in the way
await db.exec(`drop function net.http_post(text, jsonb, jsonb); drop function realtime.send(jsonb, text, text, boolean);`);
await as(B);
await q(`select public.add_comment($1, 'e1', 'Works anyway')`, [A]);
await q(`select public.like_entry($1, 'e1', true)`, [A]);
assert.equal((await q(`select count(*)::int c from public.entry_comments where body = 'Works anyway'`))[0].c, 1);
ok('with Realtime and pg_net missing, likes and comments are still saved');

// The channel's rule
const policy = (await q(`select pg_get_expr(polqual, polrelid) e from pg_policy where polname = 'Own news channel'`))[0].e;
assert.match(policy, /news:/);
ok('only you can listen on your news channel');

console.log(`all ${n} checks passed`);
