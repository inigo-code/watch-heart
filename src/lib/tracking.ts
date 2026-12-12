import type { ShowInfo } from '@/api/episodes';
import { isoDate, parseIso, today } from '@/lib/dates';
import type { Track, WatchItem } from '@/store/types';

// The rules of the episode tracker. Pure, so they're easy to check.

export const epKey = (season: number, number: number) => `s${season}e${number}`;

/** The day kept for an episode seen on a day you don't remember. Sorts before every real day. */
export const UNKNOWN_DAY = '0001-01-01';

/** When a viewing happened: a day, or "don't remember" (`undated`). */
export type Day = { watchedOn: string; undated?: boolean };

/** The day an episode of this viewing counts as seen. */
export const seenDay = (d: Day) => (d.undated ? UNKNOWN_DAY : d.watchedOn);
export const parseKey = (key: string) => {
  const m = key.match(/^s(\d+)e(\d+)$/);
  return m ? { season: Number(m[1]), number: Number(m[2]) } : null;
};

const upTo = (a: { season: number; number: number }, b: { season: number; number: number }) => a.season < b.season || (a.season === b.season && a.number <= b.number);

/** What's known of a show's episodes: seasons, the last one out at the last check, and the dated ones to come. */
type Aired = Pick<Track, 'seasons' | 'lastAired'> & Partial<Pick<Track, 'nextAir' | 'upcoming'>>;

/** The dated episodes to come, as of the last check, soonest first. */
const dated = (t: Partial<Pick<Track, 'nextAir' | 'upcoming'>>) =>
  [...(t.upcoming ?? []), ...(t.nextAir ? [t.nextAir] : [])].sort((a, b) => a.date.localeCompare(b.date) || a.season - b.season || a.number - b.number);

/**
 * The latest episode out by `todayIso`: the last one aired at the last check, or a dated one whose day has come
 * since (TMDB can take a day or more to move an episode from "next" to "last").
 */
export function latestAired(t: Aired, todayIso = today()): { season: number; number: number } | null {
  let last = t.lastAired;
  for (const e of dated(t)) if (e.date <= todayIso && (!last || !upTo(e, last))) last = { season: e.season, number: e.number };
  return last;
}

/** The next episode still to air after `todayIso`, with its day, if one is dated. */
export function nextAiring(t: Partial<Pick<Track, 'nextAir' | 'upcoming'>>, todayIso = today()) {
  return dated(t).find((e) => e.date > todayIso) ?? null;
}

/** Every regular episode that has aired, in order. */
export function airedKeys(t: Aired, todayIso = today()): string[] {
  const last = latestAired(t, todayIso);
  if (!last) return [];
  const out: string[] = [];
  for (const s of [...t.seasons].sort((a, b) => a.n - b.n)) {
    for (let e = 1; e <= s.count; e++) if (upTo({ season: s.n, number: e }, last)) out.push(epKey(s.n, e));
  }
  return out;
}

/** One season's aired episodes, in order. */
export function seasonAired(t: Aired, season: number, todayIso = today()): string[] {
  return airedKeys(t, todayIso).filter((k) => parseKey(k)?.season === season);
}

/**
 * Whether a show's details want looking up again: not looked up for `staleMs`, or a dated episode's day has
 * come since the last look.
 */
export function wantsCheck(t: Pick<Track, 'checkedAt' | 'nextAir'>, now: number, staleMs: number) {
  if (now - t.checkedAt > staleMs) return true;
  return !!t.nextAir && t.nextAir.date <= isoDate(new Date(now)) && parseIso(t.nextAir.date).getTime() > t.checkedAt;
}

/**
 * A viewing's date changed: its episodes that were seen on its old day move to the new one. An episode
 * first seen in another viewing keeps that day.
 */
export function redated(seen: Track['seen'], keys: string[], from: string, to: string): Track['seen'] {
  const out = { ...seen };
  for (const k of keys) if (out[k] === from) out[k] = to;
  return out;
}

/** The next aired episode not seen yet, in order. */
export function nextUp(t: Track, todayIso = today()): { season: number; number: number } | null {
  const key = airedKeys(t, todayIso).find((k) => !t.seen[k]);
  return key ? parseKey(key) : null;
}

export function counts(t: Track, todayIso = today()) {
  const aired = airedKeys(t, todayIso);
  const seen = aired.filter((k) => t.seen[k]).length;
  const total = t.seasons.reduce((n, s) => n + s.count, 0);
  return { aired: aired.length, seen, total, left: aired.length - seen };
}

/**
 * A progress note as it's shown. Notes saved before 1.7.0 used dots ("S1 · Ep 3–5 · S2 · Ep 1",
 * "Season 2 · 3 episodes"); they read as "S1 Ep 3–5; S2 Ep 1" and "Season 2, 3 episodes".
 */
export const plainProgress = (p: string) =>
  p.replace(/\bS(\d+) · (?=Ep\b)/g, 'S$1 ').replace(/ · (?=S\d)/g, '; ').replace(/ · /g, ', ');

/** "S1 Ep 3–5", "S1 Ep 3, 7", "S1 Ep 9–10; S2 Ep 1": what a day's episodes add up to. */
export function progressLabel(keys: string[]): string {
  const bySeason = new Map<number, number[]>();
  for (const k of keys) {
    const e = parseKey(k);
    if (e) bySeason.set(e.season, [...(bySeason.get(e.season) ?? []), e.number]);
  }
  return [...bySeason.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([s, nums]) => {
      const sorted = [...new Set(nums)].sort((a, b) => a - b);
      const runs: string[] = [];
      for (let i = 0; i < sorted.length; i++) {
        let j = i;
        while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
        runs.push(j > i ? `${sorted[i]}–${sorted[j]}` : String(sorted[i]));
        i = j;
      }
      return `S${s} Ep ${runs.join(', ')}`;
    })
    .join('; ');
}

export const newTrack = (now: number): Track => ({ status: 'watching', seen: {}, seasons: [], lastAired: null, nextAir: null, ended: false, checkedAt: 0, startedAt: now });

/**
 * A viewing went to Trash and took its episodes off the tracker. When nothing of the show is left (no ticked
 * episode, no other viewing), you aren't watching it any more, so it leaves Watching instead of sitting
 * there at "0 of 12 seen": 'remove' when it came onto the watchlist only because the show was tracked
 * (added and tracked in the same moment), 'untrack' when it was on the watchlist before, so it goes back to To watch.
 * Putting the viewing back tracks the show again.
 */
export function afterTrash(item: WatchItem, seenLeft: number, otherViewings: number): 'keep' | 'untrack' | 'remove' {
  if (!item.track || seenLeft > 0 || otherViewings > 0) return 'keep';
  return Math.abs(item.addedAt - item.track.startedAt) < 10_000 ? 'remove' : 'untrack';
}

/** A track with fresh show details. */
export function withInfo(t: Track | undefined, info: ShowInfo, now: number): Track {
  const base = t ?? newTrack(now);
  const upcoming = info.upcoming ?? base.upcoming;
  // The next episode's day in your own time zone, when its exact time is known.
  const local = upcoming?.find((e) => e.season === info.nextAir?.season && e.number === info.nextAir?.number);
  const nextAir = local ? { season: local.season, number: local.number, date: local.date } : info.nextAir;
  return settle({ ...base, seasons: info.seasons.map(({ n, count }) => ({ n, count })), lastAired: info.lastAired, nextAir, upcoming, ended: info.ended, checkedAt: now });
}

/** The season you're on: the latest one you've ticked an episode of. 0 before you've started. */
export function seasonOn(seen: Track['seen']) {
  return Math.max(0, ...Object.keys(seen).map((k) => parseKey(k)?.season ?? 0));
}

/** How many tick and untick times a show keeps, newest first, and for how long. Older ones merge as before. */
export const MOST_CHANGES = 200;
export const CHANGES_KEPT_MS = 60 * 24 * 60 * 60 * 1000;

/** The newest `MOST_CHANGES` times, none older than `CHANGES_KEPT_MS` when `now` is given; undefined when none are left. */
function pruned(changed: Record<string, number>, now?: number): Record<string, number> | undefined {
  const kept = Object.entries(changed)
    .filter(([, at]) => now === undefined || now - at <= CHANGES_KEPT_MS)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MOST_CHANGES);
  return kept.length ? Object.fromEntries(kept) : undefined;
}

/** `next`, with the time of every episode ticked or unticked since `before`, for merging with another phone. */
export function stamped(before: Pick<Track, 'seen'> | undefined, next: Track, now: number): Track {
  const was = before?.seen ?? {};
  const changed = { ...next.changed };
  let any = false;
  for (const k of new Set([...Object.keys(was), ...Object.keys(next.seen)])) {
    if (!was[k] === !next.seen[k]) continue;
    changed[k] = now;
    any = true;
  }
  if (!any) return next;
  const out: Track = { ...next, changed: pruned(changed, now) };
  if (!out.changed) delete out.changed;
  return out;
}

/**
 * Two phones changed the same show: the newer details win, and every tick and rating from both stays,
 * except where one phone unticked an episode after the other ticked it. That's known from `changed`;
 * an episode neither phone has a time for (an older app version's change) keeps its tick, as before.
 */
export function mergeTrack(mine: Track, theirs: Track): Track {
  const fresher = theirs.checkedAt > mine.checkedAt ? theirs : mine;
  const seen = { ...theirs.seen, ...mine.seen };
  const ratings = { ...theirs.ratings, ...mine.ratings };
  const changed: Record<string, number> = { ...theirs.changed };
  for (const [k, at] of Object.entries(mine.changed ?? {})) if (!(changed[k] > at)) changed[k] = at;

  for (const k of Object.keys(changed)) {
    const m = mine.changed?.[k];
    const t = theirs.changed?.[k];
    // The phone that changed this episode last. A tie keeps the tick, as before.
    const last = t === undefined || (m !== undefined && m > t) ? mine : m === undefined || t > m ? theirs : null;
    if (!last) continue;
    if (last.seen[k]) {
      seen[k] = last.seen[k];
      continue;
    }
    const other = last === mine ? theirs : mine;
    // The other phone has no time for it (an older version ticked it): its tick wins only from a later day.
    if (other.changed?.[k] === undefined && other.seen[k] && other.seen[k] > isoDate(new Date(changed[k]))) {
      delete changed[k];
      continue;
    }
    delete seen[k];
    delete ratings[k];
  }

  const merged: Track = { ...mine, ...(fresher === theirs ? { seasons: theirs.seasons, lastAired: theirs.lastAired, nextAir: theirs.nextAir, upcoming: theirs.upcoming, ended: theirs.ended, checkedAt: theirs.checkedAt } : {}), seen, ratings };
  const times = pruned(changed);
  if (times) merged.changed = times;
  else delete merged.changed;
  return settle(merged);
}

/**
 * Completed once you've seen every episode out (watching or paused) and no more are on the way: the show has
 * ended, or no next episode has a date (TMDB calls a series "returning" until someone marks it ended, often
 * long after the last season, as with a whole season out on one day). Back to watching when new episodes
 * appear or the next one gets a date, so a show that returns comes back by itself, under Coming back, with
 * its reminders. Caught up with a next episode dated stays watching.
 */
export function settle(t: Track, todayIso = today()): Track {
  const c = counts(t, todayIso);
  const caughtUp = c.aired > 0 && c.left === 0;
  if ((t.ended || !t.nextAir) && caughtUp && (t.status === 'watching' || t.status === 'paused')) return { ...t, status: 'completed' };
  if (t.status === 'completed' && (c.left > 0 || (!t.ended && t.nextAir))) return { ...t, status: 'watching' };
  return t;
}

const DAY = 24 * 60 * 60 * 1000;

/** The day you last ticked an episode of it (or started tracking). Days you don't remember don't count. */
export function lastSeenDay(t: Track): string {
  const days = Object.values(t.seen).filter((d) => d !== UNKNOWN_DAY).sort();
  return days[days.length - 1] ?? isoDate(new Date(t.startedAt));
}

/**
 * Watching (on Home and the Watchlist), grouped the way you'd think about it: ONGOING (watched in the last month, episodes
 * waiting), OLD FRIENDS (episodes waiting, untouched for a month), COMING BACK (all caught up, more to come).
 */
export function continueWatching(items: WatchItem[], todayIso: string) {
  const ongoing: WatchItem[] = [];
  const oldFriends: WatchItem[] = [];
  const comingBack: WatchItem[] = [];
  const today = Date.parse(todayIso);
  for (const w of items) {
    // Settled here too, for shows saved before the last check.
    const t = w.track && settle(w.track, todayIso);
    if (!t || t.status === 'dropped' || t.status === 'completed') continue;
    const c = counts(t, todayIso);
    const idle = (today - Date.parse(lastSeenDay(t))) / DAY;
    if (c.left > 0) (t.status === 'watching' && idle <= 30 ? ongoing : oldFriends).push(w);
    else if (!t.ended && t.nextAir) comingBack.push(w);
  }
  const recent = (a: WatchItem, b: WatchItem) => lastSeenDay(b.track!).localeCompare(lastSeenDay(a.track!));
  const soonest = (a: WatchItem, b: WatchItem) => (nextAiring(a.track!, todayIso)?.date ?? '9999').localeCompare(nextAiring(b.track!, todayIso)?.date ?? '9999');
  return { ongoing: ongoing.sort(recent), oldFriends: oldFriends.sort(recent), comingBack: comingBack.sort(soonest) };
}
