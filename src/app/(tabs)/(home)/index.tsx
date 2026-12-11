import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/AppText';
import { Tap } from '@/components/Motion';
import { usePullRefresh } from '@/components/PullRefresh';
import { tmdbKey } from '@/api';
import { watchRegion } from '@/api/omdb';
import { refreshAnswers } from '@/api/cache';
import { inCinemasQuery, nowPlayingTmdb, trendingAllTmdb } from '@/api/tmdb';
import { AppHeader } from '@/components/AppHeader';
import { FriendsRow } from '@/components/home/FriendsRow';
import { Greeting } from '@/components/home/Greeting';
import { PeopleRow } from '@/components/home/PeopleRow';
import { NotifyInvite } from '@/components/home/NotifyInvite';
import { OfflineNote } from '@/components/home/OfflineNote';
import { UpNextHero } from '@/components/home/UpNextHero';
import { WeekStrip } from '@/components/home/WeekStrip';
import { RegionalRows } from '@/components/home/RegionalRows';
import { browse } from '@/components/discover/browse';
import { MovieNightCard, useMovieNights } from '@/components/MovieNight';
import { RankedRow, RowHead, TitleRow, rail } from '@/components/title/Rows';
import { today } from '@/lib/dates';
import { inCountry } from '@/lib/discover';
import { isOffline } from '@/lib/errors';
import { useNudges } from '@/lib/useNudges';
import { homeLanguage } from '@/lib/regional';
import { favouriteSeeds, forYou } from '@/lib/home';
import { font, fonts, useTheme } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import { continueWatching, counts, nextUp } from '@/lib/tracking';
import { useSettings } from '@/settings/SettingsProvider';
import { useDiary } from '@/store/DiaryStore';
import { useSync } from '@/sync/SyncProvider';
import { useFriends } from '@/friends/FriendsProvider';
import type { Title, WatchItem } from '@/store/types';

/**
 * Home: your diary first (this week, what you're watching, friends), then ways to something new: what the
 * world is watching this week, picks from what you loved, what's in cinemas where you are, and new releases
 * from there. Your watchlist has its own tab; everything else to browse lives in Find.
 */
export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
  const key = tmdbKey(settings.tmdbKey);
  const region = watchRegion(settings.watchRegion);
  const { entries, watchlist, viewingsOf } = useDiary();
  const { nights } = useMovieNights();
  const [cinema, setCinema] = useState<{ region: string; titles: Title[] } | null>(null);
  const [picks, setPicks] = useState<{ seeds: string; titles: Title[] } | null>(null);
  const [trending, setTrending] = useState<Title[] | null>(null);
  const lang = homeLanguage(region, settings.homeLanguage);
  // Each pull to refresh asks everything again.
  const [round, setRound] = useState(0);
  const friends = useFriends();
  const sync = useSync();

  // In cinemas is the one row every Home asks for; when it can't reach TMDB, Home says you seem to be offline.
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (!key) return;
    nowPlayingTmdb(key, region)
      .then((titles) => {
        setCinema({ region, titles });
        setOffline(false);
      })
      .catch((e: unknown) => {
        setCinema((c) => c ?? { region, titles: [] });
        setOffline(isOffline(e));
      });
  }, [key, region, round]);

  // Trending this week, everywhere (films and series, as on Letterboxd's popular this week). Offline, the row
  // keeps what it had, or is left out.
  useEffect(() => {
    if (!key) return;
    let live = true;
    trendingAllTmdb(key)
      .then((titles) => live && setTrending(titles))
      .catch(() => live && setTrending((t) => t ?? []));
    return () => {
      live = false;
    };
  }, [key, round]);

  const seeds = useMemo(() => favouriteSeeds(entries), [entries]);
  const seedKey = seeds.map((s) => s.sourceId).join(',');
  useEffect(() => {
    if (!key || !seedKey) return;
    let live = true;
    // Offline, every seed's lookup comes back empty: keep the picks already showing, else the row is left out.
    const settle = (titles: Title[]) => live && setPicks((p) => (titles.length || p?.seeds !== seedKey ? { seeds: seedKey, titles } : p));
    forYou(key, seeds, entries, watchlist)
      .then(settle)
      .catch(() => settle([]));
    return () => {
      live = false;
    };
    // The picks follow your favourites; a new viewing of something else doesn't need a refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, seedKey, round]);

  const pull = usePullRefresh(theme, async () => {
    refreshAnswers();
    setRound((r) => r + 1);
    await Promise.all([friends.refresh(), sync.syncNow()]);
  });

  const seen = (t: Title) => viewingsOf(t.source, t.sourceId).length > 0;
  const up = continueWatching(watchlist, today());
  const continuing = [...up.ongoing, ...up.oldFriends].slice(0, 10);
  // The hero is the show you're in the middle of (Poster and print); the rest stay in the Watching row.
  const hero = continuing.find((w) => nextUp(w.track!)) ?? null;
  const others = hero ? continuing.filter((w) => w.id !== hero.id) : continuing;
  const trendingTitles = !key ? [] : trending;
  const forYouTitles = !key ? [] : picks?.seeds === seedKey ? picks.titles : null;
  // Without a TMDB key nothing is asked for, so the row counts as loaded with nothing in it.
  const cinemaTitles = !key ? [] : cinema?.region === region ? cinema.titles : null;
  // The weekend and new-this-week alerts suggest the most popular film in cinemas.
  useNudges(cinemaTitles?.[0] ?? null);

  return (
    <ScrollView
      refreshControl={pull}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 32 }]}
    >
      <AppHeader theme={theme} />

      <Greeting theme={theme} />

      {offline && <OfflineNote theme={theme} />}

      {hero && <UpNextHero item={hero} theme={theme} />}

      <WeekStrip entries={entries} theme={theme} showLog={!hero} />

      <NotifyInvite />

      {nights[0] && <MovieNightCard night={nights[0]} theme={theme} showTitle />}

      {others.length > 0 && (
        <View style={styles.block}>
          <RowHead title="Watching" theme={theme} more="All" onMore={() => router.navigate({ pathname: '/watchlist', params: { view: 'watching' } })} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={rail.edge} contentContainerStyle={styles.resumeRow}>
            {others.map((w) => (
              <ResumeCard key={w.id} item={w} theme={theme} wide={others.length === 1} />
            ))}
          </ScrollView>
        </View>
      )}

      <FriendsRow round={round} theme={theme} />

      <PeopleRow round={round} theme={theme} />

      {(trendingTitles === null || trendingTitles.length > 0) && (
        <View style={styles.block}>
          <RowHead title="Trending this week" theme={theme} more="See all" onMore={() => router.navigate('/search')} />
          {trendingTitles ? <RankedRow titles={trendingTitles} theme={theme} seen={seen} /> : <Skeleton theme={theme} width={112} />}
        </View>
      )}

      {seeds.length > 0 && (forYouTitles === null || forYouTitles.length > 0) && (
        <View style={styles.block}>
          <View style={styles.headGroup}>
            <RowHead title="For you" theme={theme} />
            <Text style={[styles.because, { color: theme.textMuted }]} numberOfLines={1}>
              Because you loved {seeds[0].title}
              {seeds.length > 1 ? ` and ${seeds.length - 1} more` : ''}
            </Text>
          </View>
          {forYouTitles ? <TitleRow titles={forYouTitles} theme={theme} seen={seen} /> : <Skeleton theme={theme} />}
        </View>
      )}

      {(cinemaTitles === null || cinemaTitles.length > 0) && (
        <View style={styles.block}>
          <RowHead title={`In cinemas in ${inCountry(region)}`} theme={theme} more="See all" onMore={() => browse(inCinemasQuery(region), `In cinemas in ${inCountry(region)}`)} />
          {cinemaTitles ? <TitleRow titles={cinemaTitles} theme={theme} seen={seen} /> : <Skeleton theme={theme} />}
        </View>
      )}

      <RegionalRows key={`${lang?.code ?? ''}:${round}`} region={region} mine={lang} theme={theme} seen={seen} />

      <Pressable
        onPress={() => router.navigate({ pathname: '/search', params: { mode: 'discover' } })}
        accessibilityRole="button"
        style={({ pressed }) => [styles.discover, { backgroundColor: theme.chip, opacity: pressed ? 0.8 : 1 }]}
      >
        <Ionicons name="compass-outline" size={18} color={theme.text} />
        <Text style={[styles.discoverText, { color: theme.text }]}>Discover more</Text>
      </Pressable>
    </ScrollView>
  );
}

/**
 * A show you're part-way through, as a player's resume card: the backdrop (the poster when there is none), the
 * next episode on a badge, the name over a dark fade at the foot, and how far through what has aired along the
 * bottom edge. One show alone takes the page's width.
 */
function ResumeCard({ item: w, theme, wide }: { item: WatchItem; theme: Theme; wide: boolean }) {
  const { width: screen } = useWindowDimensions();
  const width = wide ? screen - 32 : Math.min(280, screen * 0.72);
  const next = nextUp(w.track!);
  const c = counts(w.track!);
  const done = c.aired ? c.seen / c.aired : 0;
  const picture = w.backdropUrl ?? w.posterUrl;
  return (
    <Tap
      onPress={() => router.push({ pathname: '/track', params: { id: w.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${w.title}${next ? `, next: season ${next.season} episode ${next.number}` : ''}${c.left ? `, ${c.left} to go` : ''}`}
      style={{ width }}
    >
      <View style={[styles.resume, { height: Math.round(width * 9 / 16), backgroundColor: theme.card }]}>
        {picture ? <Image source={picture} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} recyclingKey={w.id} /> : null}
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.82)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
        {next && (
          <View style={[styles.episodeTop, { backgroundColor: theme.accentOnDark }]}>
            <Text style={[styles.episodeText, { color: '#120F08' }]}>
              S{next.season} E{next.number}
            </Text>
          </View>
        )}
        <View style={styles.resumeFoot}>
          <Text style={styles.resumeTitle} numberOfLines={1}>
            {w.title}
          </Text>
          {c.left > 0 && (
            <Text style={styles.resumeSub} numberOfLines={1}>
              {c.left === 1 ? '1 episode to go' : `${c.left} episodes to go`}
            </Text>
          )}
        </View>
        {/* How far through what has aired, as on a player's resume bar. */}
        <View style={styles.resumeTrack}>
          <View style={[styles.trackFill, { width: `${Math.round(done * 100)}%`, backgroundColor: theme.accentOnDark }]} />
        </View>
      </View>
    </Tap>
  );
}

/** Grey poster shapes while a row loads, so the page keeps its shape. */
function Skeleton({ theme, width = 104 }: { theme: Theme; width?: number }) {
  return (
    <View style={styles.row} accessibilityLabel="Loading">
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ width, height: width * 1.5, borderRadius: 6, backgroundColor: theme.card }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 32 },
  block: { gap: 10 },
  row: { flexDirection: 'row', gap: 12, paddingRight: 16 },
  headGroup: { gap: 4 },
  because: { fontFamily: fonts.ui, fontSize: font.caption, lineHeight: 17 },
  episode: { position: 'absolute', left: 6, bottom: 6, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  episodeTop: { position: 'absolute', left: 10, top: 10, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  trackFill: { height: 3, borderRadius: 2 },
  resumeRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 16 },
  resume: { borderRadius: 10, overflow: 'hidden', justifyContent: 'flex-end' },
  resumeFoot: { paddingHorizontal: 12, paddingBottom: 14, gap: 1 },
  resumeTitle: { fontFamily: fonts.uiSemibold, fontSize: font.headline, color: '#F4EFE6' },
  resumeSub: { fontFamily: fonts.ui, fontSize: font.caption, color: 'rgba(244,239,230,0.78)' },
  resumeTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.22)' },
  episodeText: { fontFamily: fonts.uiSemibold, fontSize: 12 },
  discover: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingVertical: 10, borderRadius: 24 },
  discoverText: { fontFamily: fonts.uiSemibold, fontSize: font.footnote },
});
