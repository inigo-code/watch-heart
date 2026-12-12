-- Watch Heart: likes and comments arrive at once.
-- Paste into Supabase Dashboard -> SQL Editor -> New query, then Run. Safe to run more than once.
-- Needs entry-social.sql (and entry-reactions.sql) first. Without it everything still works the old way: the
-- website's bell checks every few minutes and the phone checks in the background about twice a day.
--
-- What it does, the moment someone likes or comments:
--   * Tells each person it's news for (the same people social_news() lists it for) on their own private
--     Realtime channel, "news:<their id>". The message carries nothing but the kind; the website's bell
--     then asks social_news() as before, so who-sees-what stays in one place.
--   * Sends a phone notification through Expo's push service (https://exp.host, free, no key) to each of
--     their phones that saved a push address with save_push_token(). The words are the app's own:
--     "Sam commented on Dune", the comment cut to 140 characters, and where a tap goes.
--   * Never stands in the way: if anything here fails, the like or comment is still saved.
--
-- A phone saves its address when you're signed in with friend notifications on, and drops it when you sign out
-- or turn them off. Addresses not refreshed for 60 days (the app refreshes on every start) aren't used.

create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------------------------------------
-- Push addresses: one row per phone. No one reads the table directly.

create table if not exists public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;

create or replace function public.save_push_token(token text)
returns void
language sql volatile security definer set search_path = ''
as $$
  -- The same phone signing in to another account moves its address there.
  insert into public.push_tokens (token, user_id, updated_at)
  select save_push_token.token, (select auth.uid()), now()
  where (select auth.uid()) is not null and save_push_token.token like 'ExponentPushToken[%]' and char_length(save_push_token.token) < 200
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
$$;

create or replace function public.drop_push_token(token text)
returns void
language sql volatile security definer set search_path = ''
as $$
  delete from public.push_tokens t where t.token = drop_push_token.token and t.user_id = (select auth.uid());
$$;

revoke all on function public.save_push_token(text) from public, anon;
revoke all on function public.drop_push_token(text) from public, anon;
grant execute on function public.save_push_token(text) to authenticated;
grant execute on function public.drop_push_token(text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Who can see an entry, asked for someone other than the person signed in (can_see_entry() asks for them).

create or replace function public.entry_visible_to(viewer uuid, owner uuid, entry text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select (
      viewer = owner
      or (
        exists (select 1 from public.friendships f where f.user_id = viewer and f.friend_id = owner)
        and public.shares(owner, 'diary')
        and not public.blocked_between(viewer, owner)
      )
    )
    and exists (
      select 1 from public.entries e
      where e.user_id = owner and e.id = entry and not e.removed and e.data ->> 'deletedAt' is null
    );
$$;
revoke all on function public.entry_visible_to(uuid, uuid, text) from public, anon, authenticated;

-- A comment cut to fit a notification, on a word where it can (the app's excerpt()).
create or replace function public.push_excerpt(body text, most int default 140)
returns text
language sql immutable set search_path = ''
as $$
  with one as (select trim(regexp_replace(coalesce(body, ''), '\s+', ' ', 'g')) as t),
  cut as (select t, left(t, most) as c from one)
  select case
    when char_length(t) <= most then t
    else regexp_replace(
      case when strpos(reverse(c), ' ') > 0 and char_length(c) - strpos(reverse(c), ' ') > most * 0.6
           then left(c, char_length(c) - strpos(reverse(c), ' '))
           else c end,
      '[\s,.;:!?-]+$', '') || '…'
  end
  from cut;
$$;

-- ---------------------------------------------------------------------------------------------
-- Telling people. `news` rows: who it's for, the kind (like, comment, reply, also), and the words.

create or replace function public.send_social_news(
  recipients uuid[], kinds text[], owner uuid, entry text, who uuid, body text, news_id text
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  who_name text := public.display_name(who);
  entry_title text := coalesce((select nullif(e.data ->> 'title', '') from public.entries e where e.user_id = owner and e.id = entry), '');
  msgs jsonb := '[]'::jsonb;
  i int;
  r uuid;
  k text;
  what text;
  head text;
  line text;
  url text;
begin
  for i in 1 .. coalesce(array_length(recipients, 1), 0) loop
    r := recipients[i];
    k := kinds[i];
    begin
      perform realtime.send(jsonb_build_object('kind', k), 'news', 'news:' || r::text, true);
    exception when others then null;
    end;
    what := coalesce(nullif(entry_title, ''), case when k in ('like', 'comment') then 'your entry' else 'an entry' end);
    head := case k
      when 'like' then case when body is null then who_name || ' liked your entry' else who_name || ' reacted ' || body || ' to your entry' end
      when 'comment' then who_name || ' commented on ' || what
      when 'reply' then who_name || ' replied on ' || what
      else who_name || ' also commented on ' || what
    end;
    line := case when k = 'like' then what else public.push_excerpt(body) end;
    url := case when r = owner then '/entry/' || entry
                else '/friend-entry/' || entry || '?owner=' || owner::text end;
    select msgs || coalesce(jsonb_agg(jsonb_build_object(
             'to', t.token, 'title', head, 'body', line, 'sound', 'default', 'priority', 'high',
             'channelId', 'friends', 'data', jsonb_build_object('url', url, 'newsId', news_id))), '[]'::jsonb)
      into msgs
      from public.push_tokens t
      where t.user_id = r and t.updated_at > now() - interval '60 days';
  end loop;
  if jsonb_array_length(msgs) > 0 then
    begin
      perform net.http_post(
        url := 'https://exp.host/--/api/v2/push/send',
        body := msgs,
        headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
      );
    exception when others then null;
    end;
  end if;
end;
$$;
revoke all on function public.send_social_news(uuid[], text[], uuid, text, uuid, text, text) from public, anon, authenticated;

-- A new like (an emoji changing on an old one isn't news, as in social_news()).
create or replace function public.entry_like_news()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  begin
    if new.user_id <> new.owner_id
       and not public.blocked_between(new.owner_id, new.user_id)
       and public.entry_visible_to(new.owner_id, new.owner_id, new.entry_id) then
      perform public.send_social_news(
        array[new.owner_id], array['like'], new.owner_id, new.entry_id, new.user_id,
        nullif(new.emoji, '❤️'), 'like-' || new.entry_id || '-' || new.user_id::text
      );
    end if;
  exception when others then null;
  end;
  return null;
end;
$$;

-- A new comment: the entry's owner, and everyone who commented on it before (as social_news() has it).
create or replace function public.entry_comment_news()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  rs uuid[];
  ks text[];
begin
  begin
    select coalesce(array_agg(p.who order by p.who), '{}'), coalesce(array_agg(p.kind order by p.who), '{}')
      into rs, ks
      from (
        select new.owner_id as who, 'comment'::text as kind
        where new.author_id <> new.owner_id
        union
        select distinct c.author_id, case when new.author_id = new.owner_id then 'reply' else 'also' end
        from public.entry_comments c
        where c.owner_id = new.owner_id and c.entry_id = new.entry_id and c.created_at < new.created_at
          and c.author_id <> new.author_id and c.author_id <> new.owner_id
      ) p
      where not public.blocked_between(p.who, new.author_id)
        and public.entry_visible_to(p.who, new.owner_id, new.entry_id);
    if array_length(rs, 1) > 0 then
      perform public.send_social_news(rs, ks, new.owner_id, new.entry_id, new.author_id, new.body, 'comment-' || new.id::text);
    end if;
  exception when others then null;
  end;
  return null;
end;
$$;

drop trigger if exists entry_like_news on public.entry_likes;
create trigger entry_like_news after insert on public.entry_likes for each row execute function public.entry_like_news();
drop trigger if exists entry_comment_news on public.entry_comments;
create trigger entry_comment_news after insert on public.entry_comments for each row execute function public.entry_comment_news();

-- ---------------------------------------------------------------------------------------------
-- Only you can listen on your own news channel.

-- realtime.messages already has row level security on; this only adds who may read.
drop policy if exists "Own news channel" on realtime.messages;
create policy "Own news channel" on realtime.messages
  for select to authenticated
  using ((select realtime.topic()) = 'news:' || (select auth.uid())::text and realtime.messages.extension = 'broadcast');
