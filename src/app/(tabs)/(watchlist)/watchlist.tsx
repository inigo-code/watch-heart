import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyScene } from '@/components/EmptyScene';
import { Text } from '@/components/AppText';
import { trackable } from '@/api/episodes';
import { ActionSheet } from '@/components/ActionSheet';
import { ContinueWatching } from '@/components/ContinueWatching';
import { useDaySheet } from '@/components/DaySheet';
import { AddToList } from '@/components/lists/AddToList';
import { MovieNightSheet, nightLabel, useMovieNights } from '@/components/MovieNight';
import { openTitle } from '@/components/title/Rows';
import { Chip, KindBadge, Poster } from '@/components/Film';
import { Pop, Rise, Tap, useReducedMotion } from '@/components/Motion';
import { usePullRefresh } from '@/components/PullRefresh';
import { Segments } from '@/components/Segments';
import { useConfirm, watchlistAsk } from '@/components/Confirm';
import { useToast } from '@/components/Toast';
import { formatRuntime } from '@/lib/dates';
import { useQuickLog } from '@/lib/useQuickLog';
import { font, fonts, KIND_COLORS, pageTitle, useTheme } from '@/lib/theme';
import { useLists } from '@/lists/ListsProvider';
import { useSettings } from '@/settings/SettingsProvider';
import type { Theme } from '@/lib/theme';
import { titleOf, useDiary } from '@/store/DiaryStore';
import { useSync } from '@/sync/SyncProvider';
import type { MediaKind, WatchItem } from '@/store/types';

type Filter = 'all' | MediaKind;
type Sort = 'added' | 'title' | 'year' | 'runtime';
type Side = 'next' | 'watching';

const SORTS: Record<Sort, { label: string; next: Sort }> = {
  added: { label: 'Recently added', next: 'title' },
  title: { label: 'A–Z', next: 'year' },
  year: { label: 'Newest release', next: 'runtime' },
  runtime: { label: 'Shortest first', next: 'added' },
};

/** A film's running time, or a series' or anime's per episode (that's what TMDB, TVmaze and AniList give). */
const runtimeLabel = (w: WatchItem) => (w.runtime ? `${formatRuntime(w.runtime)}${w.kind === 'movie' ? '' : ' per ep'}` : null);

const COLS = 3;
const GAP = 12;
// The roulette: this many posters flicker past, each a little slower than the last.
const ROLLS = 9;

export default function WatchlistScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const confirm = useConfirm();
  const { width } = useWindowDimensions();
  const { watchlist, removeFromWatchlist, importWatchlist } = useDiary();
  const days = useDaySheet();
  const quickLog = useQuickLog();
  const { forTitle } = useMovieNights();
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('added');
  const [menu, setMenu] = useState<WatchItem | null>(null);
  const [pick, setPick] = useState<WatchItem | null>(null);
  const [listing, setListing] = useState<WatchItem | null>(null);
  const [planning, setPlanning] = useState<WatchItem | null>(null);
  const { lists } = useLists();
  const sync = useSync();
  const pull = usePullRefresh(theme, () => sync.syncNow());
  const { settings } = useSettings();
  const reduced = useReducedMotion();
  const params = useLocalSearchParams<{ view?: string }>();
  const [rolling, setRolling] = useState(false);
  const roll = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (roll.current && clearTimeout(roll.current)), []);
  // Which side of the switch: what you last tapped, unless a link (Home's "All") has asked for one since.
  const [chosen, setChosen] = useState<{ from: string | undefined; view: Side } | null>(null);
  const tile = (width - 32 - GAP * (COLS - 1)) / COLS;

  const queue = useMemo(() => watchlist.filter((w) => !w.track), [watchlist]);
  const tracked = useMemo(() => watchlist.filter((w) => w.track), [watchlist]);
  const view: Side = !tracked.length
    ? 'next'
    : chosen && chosen.from === params.view
      ? chosen.view
      : params.view === 'watching' || !queue.length
        ? 'watching'
        : 'next';
  const shown = useMemo(() => {
    const list = queue.filter((w) => filter === 'all' || w.kind === filter);
    if (sort === 'title') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'year') return [...list].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    // For something that fits the evening; titles without a running time go last.
    if (sort === 'runtime') return [...list].sort((a, b) => (a.runtime || Number.MAX_SAFE_INTEGER) - (b.runtime || Number.MAX_SAFE_INTEGER));
    return list;
  }, [queue, filter, sort]);

  const log = (w: WatchItem) => router.push({ pathname: '/log', params: { title: JSON.stringify(titleOf(w)) } });
  const remove = (w: WatchItem) =>
    confirm(
      watchlistAsk(w.title, !!w.track, () => {
        removeFromWatchlist(w.id);
        toast(`Took “${w.title}” off your watchlist`, { label: 'Undo', onPress: () => importWatchlist([w]) });
      }),
    );
  // Never the same title twice in a row, when there's a choice. A few posters flicker past first, like a
  // reel running down, and it lands with a tap you can feel.
  const spin = () => {
    const pool = shown.length > 1 && pick ? shown.filter((w) => w.id !== pick.id) : shown;
    const final = pool[Math.floor(Math.random() * pool.length)] ?? null;
    if (reduced || shown.length < 2 || !final) {
      setPick(final);
      return;
    }
    setRolling(true);
    let step = 0;
    const next = () => {
      step += 1;
      if (step >= ROLLS) {
        setPick(final);
        setRolling(false);
        if (settings.haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        return;
      }
      setPick(shown[step % shown.length]);
      roll.current = setTimeout(next, 60 + step * step * 3);
    };
    next();
  };

  const header = (
    <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
      <View style={styles.headRow}>
        <View style={styles.titleBlock}>
          <Text maxFontSizeMultiplier={1.15} accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>
            Watchlist
          </Text>
          <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>
            {queue.length ? `${queue.length} saved` : 'For later'}
          </Text>
        </View>
        <Tap onPress={() => router.push('/lists')} accessibilityRole="button" accessibilityLabel="Your lists" style={[styles.listsBtn, { backgroundColor: theme.chip }]}>
          <Ionicons name="albums-outline" size={20} color={theme.text} />
          <Text style={[styles.listsText, { color: theme.text }]} numberOfLines={1}>
            My lists
            {lists.length > 0 && <Text style={{ fontFamily: fonts.ui, color: theme.textMuted }}>{`  ${lists.length}`}</Text>}
          </Text>
        </Tap>
      </View>
      {tracked.length > 0 && (
        <Segments
          theme={theme}
          value={view}
          onChange={(v) => setChosen({ from: params.view, view: v })}
          options={[
            { key: 'next', label: 'Up next', count: queue.length },
            { key: 'watching', label: 'Watching', count: tracked.length },
          ]}
        />
      )}
      <ContinueWatching items={watchlist} theme={theme} hidden={view !== 'watching'} />
      {view === 'next' && queue.length > 0 && (
        <>
          {/* The screen's one flat gold block (DESIGN.md): the whole block is the button. */}
          <Tap
            onPress={spin}
            disabled={!shown.length}
            accessibilityRole="button"
            accessibilityLabel={`Can’t decide? Pick for me, from ${shown.length} ${shown.length === 1 ? 'title' : 'titles'}`}
            style={[styles.pickBlock, { backgroundColor: theme.accent }]}
          >
            <View style={styles.pickWords}>
              <Text style={[styles.pickTitle, { color: theme.accentText }]}>Can’t decide?</Text>
              <Text style={[styles.pickSub, { color: theme.accentText }]}>
                {shown.length === 1 ? 'Your one title, picked for tonight.' : `One of ${shown.length === queue.length ? 'your' : 'these'} ${shown.length}, picked for tonight.`}
              </Text>
            </View>
            <View style={[styles.pickBtn, { backgroundColor: theme.accentText }]}>
              <MaterialCommunityIcons name="dice-5-outline" size={20} color={theme.accent} />
              <Text style={[styles.pickText, { color: theme.accent }]} numberOfLines={1}>
                Pick for me
              </Text>
            </View>
          </Tap>
          <View style={styles.toolbar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
              <Chip theme={theme} label="All" active={filter === 'all'} onPress={() => setFilter('all')} />
              <Chip theme={theme} label="Films" color={KIND_COLORS.movie} active={filter === 'movie'} onPress={() => setFilter('movie')} />
              <Chip theme={theme} label="Series" color={KIND_COLORS.tv} active={filter === 'tv'} onPress={() => setFilter('tv')} />
              <Chip theme={theme} label="Anime" color={KIND_COLORS.anime} active={filter === 'anime'} onPress={() => setFilter('anime')} />
            </ScrollView>
            <Pressable
              onPress={() => setSort(SORTS[sort].next)}
              accessibilityRole="button"
              accessibilityLabel={`Sorted by ${SORTS[sort].label}. Change`}
              style={({ pressed }) => [styles.sortBtn, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Ionicons name="swap-vertical" size={15} color={theme.textMuted} />
              <Text style={[styles.sortText, { color: theme.textMuted }]} numberOfLines={1}>
                {SORTS[sort].label}
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={view === 'next' ? shown : []}
        refreshControl={pull}
        key={COLS}
        numColumns={COLS}
        keyExtractor={(w) => w.id}
        ListHeaderComponent={header}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        renderItem={({ item, index }) => (
          <Rise order={index} style={{ width: tile }}>
          <Tap
            // A tap opens the title's page (where you can plan a watch); a long press, the quick menu.
            onPress={() => (item.source === 'tmdb' && item.sourceId ? openTitle(titleOf(item)) : setMenu(item))}
            onLongPress={() => setMenu(item)}
            accessibilityRole="button"
            accessibilityHint="Long press for more"
            accessibilityLabel={`${item.title}${item.year ? `, ${item.year}` : ''}${sort === 'runtime' ? `, ${runtimeLabel(item) ?? 'running time not known'}` : ''}`}
          >
            <Poster uri={item.posterUrl} title={item.title} width={tile} theme={theme} radius={6} />
            <Text style={[styles.tileTitle, { color: theme.text }]} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={[styles.tileMeta, { color: theme.textMuted }]} numberOfLines={1}>
              {(sort === 'runtime' ? runtimeLabel(item) : item.year) ?? '—'}
            </Text>
            {(() => {
              const night = forTitle(item.sourceId);
              return night ? (
                <Text style={[styles.tileNight, { color: theme.accent }]} numberOfLines={1}>
                  {nightLabel(night.at)}
                </Text>
              ) : null;
            })()}
          </Tap>
          </Rise>
        )}
        ListEmptyComponent={
          view !== 'next' ? undefined : queue.length === 0 ? (
            <EmptyScene
              theme={theme}
              scene="strip"
              icon="watchlist"
              title="Nothing queued up"
              text="Tap the bookmark on any title to save it here."
              action={{ label: 'Find a title', icon: 'find', onPress: () => router.navigate('/search') }}
            />
          ) : (
            <Text style={[styles.emptyText, { color: theme.textMuted, marginTop: 24 }]}>Nothing of that kind on your list.</Text>
          )
        }
      />

      <ActionSheet
        visible={menu !== null}
        title={menu ? `${menu.title}${menu.year ? ` (${menu.year})` : ''}${menu.note ? `\n${menu.note}` : ''}` : undefined}
        onClose={() => setMenu(null)}
        actions={
          menu
            ? [
                ...(menu.source === 'tmdb' && menu.sourceId ? [{ label: 'Open the title page', icon: 'open-outline' as const, onPress: () => openTitle(titleOf(menu)) }] : []),
                { label: forTitle(menu.sourceId) ? 'Change the plan' : 'Plan a watch', icon: 'calendar-outline' as const, onPress: () => setPlanning(menu) },
                { label: 'Watched it: log now', icon: 'checkmark-done-outline', onPress: () => log(menu) },
                {
                  label: 'Watched it: just pick the day',
                  icon: 'calendar-outline',
                  onPress: () => {
                    const w = menu;
                    days.ask({ title: w.title }, (d) => quickLog(titleOf(w), d));
                  },
                },
                { label: 'Add to a list', icon: 'albums-outline' as const, onPress: () => setListing(menu) },
                ...(trackable(menu)
                  ? [{ label: 'Track episodes', icon: 'list-outline' as const, onPress: () => router.push({ pathname: '/track', params: { id: menu.id } }) }]
                  : []),
                { label: 'Take off watchlist', icon: 'bookmark-outline', destructive: true, onPress: () => remove(menu) },
              ]
            : []
        }
      />

      <AddToList item={listing} theme={theme} onClose={() => setListing(null)} />
      {planning && <MovieNightSheet t={titleOf(planning)} visible theme={theme} onClose={() => setPlanning(null)} />}
      <NextWatch
        theme={theme}
        item={pick}
        onClose={() => setPick(null)}
        onSpin={spin}
        rolling={rolling}
        tile={tile}
        onLog={(w) => (setPick(null), log(w))}
        canSpin={shown.length > 1}
      />
    </View>
  );
}

/** The roulette's result, presented like the main feature. */
function NextWatch({
  theme,
  item,
  onClose,
  onSpin,
  onLog,
  canSpin,
  rolling,
  tile,
}: {
  theme: Theme;
  item: WatchItem | null;
  onClose: () => void;
  onSpin: () => void;
  onLog: (w: WatchItem) => void;
  canSpin: boolean;
  rolling: boolean;
  tile: number;
}) {
  const { height } = useWindowDimensions();
  // Room for the card on a short phone; the title and buttons must never be pushed off it.
  const poster = Math.min(150, Math.round(height * 0.2));
  return (
    <Modal visible={item !== null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: theme.overlay }]} onPress={onClose}>
        {item && (
          <View style={[styles.feature, { backgroundColor: theme.card, borderColor: theme.border }]} onStartShouldSetResponder={() => true}>
            <Text style={[styles.featureKicker, { color: theme.textMuted }]}>Your next watch</Text>
            <Pop when={rolling ? 'rolling' : item.id}>
              {/* While it rolls, the tile-sized poster: already loaded, so nothing flashes blank. */}
              <Pressable
                onPress={() => item.source === 'tmdb' && item.sourceId && (onClose(), openTitle(titleOf(item)))}
                accessibilityRole="button"
                accessibilityLabel={`Open ${item.title}`}
                style={{ width: poster, height: poster * 1.5, alignItems: 'center', justifyContent: 'center' }}
              >
                {rolling ? (
                  <Poster uri={item.posterUrl} title={item.title} width={tile} theme={theme} radius={8} style={{ transform: [{ scale: poster / tile }] }} />
                ) : (
                  <Poster uri={item.posterUrl} title={item.title} width={poster} theme={theme} radius={8} style={{ boxShadow: '0 12px 30px rgba(0,0,0,0.5)' }} />
                )}
              </Pressable>
            </Pop>
            {/* The badge sets itself at the start of a row; the pick is centred. */}
            <View style={styles.featureBadge}>
              <KindBadge kind={item.kind} theme={theme} />
            </View>
            <Text style={[styles.featureTitle, { color: theme.text }]} numberOfLines={2}>
              {item.title}
            </Text>
            {!!item.year && (
              <Text style={[styles.featureMeta, { color: theme.textMuted }]} numberOfLines={2}>
                {item.year}
                {item.credit ? `, ${item.credit}` : ''}
              </Text>
            )}
            {!!item.note && (
              <Text style={[styles.featureMeta, { color: theme.textMuted }]} numberOfLines={2}>
                “{item.note}”
              </Text>
            )}
            <View style={styles.featureButtons}>
              <Tap onPress={() => onLog(item)} disabled={rolling} style={[styles.featureBtn, { backgroundColor: theme.accent }]} accessibilityRole="button">
                <MaterialCommunityIcons name="movie-open-check-outline" size={18} color={theme.accentText} />
                <Text style={[styles.featureBtnText, { color: theme.accentText }]}>Watched it</Text>
              </Tap>
              {canSpin && (
                <Tap onPress={onSpin} disabled={rolling} style={[styles.featureBtn, { borderColor: theme.border, borderWidth: 1 }]} accessibilityRole="button">
                  <MaterialCommunityIcons name="dice-5-outline" size={18} color={theme.text} />
                  <Text style={[styles.featureBtnText, { color: theme.text }]}>Spin again</Text>
                </Tap>
              )}
            </View>
          </View>
        )}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingHorizontal: 16, gap: 18 },
  top: { gap: 12, marginBottom: 2 },
  heading: { ...pageTitle },
  // The gold word is a span a little taller than the line; the gap keeps it off the line below.
  titleBlock: { flex: 1, gap: 4 },
  sub: { fontFamily: fonts.ui, fontSize: font.footnote },
  pickBlock: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 16, borderRadius: 18 },
  pickWords: { flexGrow: 1, flexShrink: 1, flexBasis: 160, gap: 2 },
  pickTitle: { fontFamily: fonts.uiBold, fontSize: 20, lineHeight: 25 },
  pickSub: { fontFamily: fonts.uiMedium, fontSize: font.footnote, opacity: 0.9 },
  pickBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 18, borderRadius: 24 },
  pickText: { fontFamily: fonts.uiBold, fontSize: font.body },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  listsBtn: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: 16, borderRadius: 24 },
  listsText: { fontFamily: fonts.uiSemibold, fontSize: font.footnote },
  // 16 taller than it looks, so the chips' 48dp touch area isn't cut off by the scroller.
  chipScroll: { flex: 1, marginVertical: -8 },
  chips: { gap: 8, paddingVertical: 8, paddingRight: 8 },
  sortBtn: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 48 },
  sortText: { flexShrink: 1, fontFamily: fonts.uiSemibold, fontSize: font.caption },
  tileTitle: { fontSize: font.footnote, fontWeight: '700', marginTop: 6, lineHeight: 17 },
  tileNight: { fontFamily: fonts.uiSemibold, fontSize: 12, marginTop: 1 },
  tileMeta: { fontFamily: fonts.ui, fontSize: font.caption, marginTop: 2 },
  empty: { alignItems: 'center', gap: 10, paddingTop: 50, paddingHorizontal: 24 },
  emptyText: { fontFamily: fonts.ui, fontSize: font.body, textAlign: 'center', lineHeight: 21 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  feature: { width: '100%', maxWidth: 380, borderRadius: 20, borderWidth: 1, padding: 22, alignItems: 'center', gap: 10 },
  featureKicker: { fontFamily: fonts.uiSemibold, fontSize: font.caption },
  featureBadge: { alignSelf: 'center' },
  featureTitle: { fontFamily: fonts.uiBold, fontSize: font.title2, lineHeight: 29, textAlign: 'center' },
  featureMeta: { fontFamily: fonts.ui, fontSize: font.footnote, textAlign: 'center' },
  featureButtons: { gap: 8, marginTop: 8, alignSelf: 'stretch' },
  featureBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 24 },
  featureBtnText: { fontFamily: fonts.uiSemibold, fontSize: font.footnote },
});
