import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import { CineIcon } from '@/components/CineIcon';
import { onDay, useDaySheet } from '@/components/DaySheet';
import { Rise, Tap } from '@/components/Motion';
import { RowHead } from '@/components/title/Rows';
import { useToast } from '@/components/Toast';
import { counts, epKey, nextUp } from '@/lib/tracking';
import { font, fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import { useTracker } from '@/lib/useTracker';
import type { WatchItem } from '@/store/types';

const ON_PICTURE = '#FFFFFF';

/**
 * The hero on Home (Poster and print): what you're in the middle of. The show's still runs the page's full
 * width with its title printed on it in poster capitals, how far you are under it, and one gold button that
 * logs the next episode (hold it to pick the day). Tapping the picture opens its episodes.
 */
export function UpNextHero({ item: w, theme }: { item: WatchItem; theme: Theme }) {
  const tracker = useTracker();
  const toast = useToast();
  const days = useDaySheet();
  const next = nextUp(w.track!);
  const c = counts(w.track!);
  const done = c.aired ? c.seen / c.aired : 0;
  const picture = w.backdropUrl ?? w.posterUrl;
  const open = () => router.push({ pathname: '/track', params: { id: w.id } });
  const ep = next ? `S${next.season} E${next.number}` : '';
  return (
    <Rise style={styles.wrap}>
      <View style={styles.head}>
        <RowHead title="Up next" theme={theme} more="All" onMore={() => router.navigate({ pathname: '/watchlist', params: { view: 'watching' } })} />
      </View>
      <Tap onPress={open} scale={0.99} accessibilityRole="button" accessibilityLabel={`${w.title}${next ? `, up next: season ${next.season} episode ${next.number}` : ''}. Open episodes`}>
        <View style={[styles.picture, { backgroundColor: theme.card }]}>
          {picture ? <Image source={picture} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} recyclingKey={w.id} /> : null}
          <LinearGradient colors={['rgba(10,8,6,0)', 'rgba(10,8,6,0.88)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.onPicture}>
            {next && (
              <View style={[styles.tag, { backgroundColor: theme.accentOnDark }]}>
                <Text maxFontSizeMultiplier={1.3} style={styles.tagText}>
                  Up next: {ep}
                </Text>
              </View>
            )}
            <Text allowFontScaling={false} numberOfLines={2} style={styles.title}>
              {w.title.toUpperCase()}
            </Text>
          </View>
        </View>
      </Tap>
      <View style={styles.below}>
        <View style={[styles.track, { backgroundColor: theme.elevated }]}>
          <View style={[styles.fill, { width: `${Math.round(done * 100)}%`, backgroundColor: theme.accent }]} />
        </View>
        <View style={styles.counts}>
          <Text style={[styles.count, { color: theme.textMuted }]}>
            {c.seen} of {c.aired} episodes
          </Text>
          <Text style={[styles.count, { color: theme.textMuted }]}>{c.left ? `${c.left} to go` : 'All caught up'}</Text>
        </View>
        {next ? (
            <Tap
              onPress={() => {
                tracker.toggle(w, next.season, next.number);
                toast(`${w.title}: ${ep} logged today`);
              }}
              onLongPress={() =>
                days.ask({ title: `${w.title}: ${ep}` }, (d) => {
                  tracker.logOn(w, [epKey(next.season, next.number)], d);
                  toast(`${w.title}: ${ep} logged ${onDay(d)}`);
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Log ${ep} of ${w.title}`}
              accessibilityHint="Long press to choose the day"
              style={[styles.log, { backgroundColor: theme.accent }]}
            >
              <CineIcon name="log" size={20} color={theme.accentText} />
              <Text style={[styles.logText, { color: theme.accentText }]}>Log {ep}</Text>
            </Tap>
          ) : (
            <Tap onPress={open} accessibilityRole="button" style={[styles.log, { backgroundColor: theme.accent }]}>
              <Text style={[styles.logText, { color: theme.accentText }]}>Episodes</Text>
            </Tap>
          )}
      </View>
      {days.sheet}
    </Rise>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: -16, gap: 0 },
  head: { paddingHorizontal: 16, marginBottom: 10 },
  picture: { height: 250, overflow: 'hidden', justifyContent: 'flex-end' },
  onPicture: { paddingHorizontal: 16, paddingBottom: 14, gap: 6, alignItems: 'flex-start' },
  tag: { borderRadius: 12, paddingHorizontal: 10, minHeight: 24, justifyContent: 'center' },
  tagText: { fontFamily: fonts.uiBold, fontSize: 12, color: '#1A1206' },
  title: { fontFamily: fonts.poster, fontSize: 44, lineHeight: 42, paddingTop: 4, color: ON_PICTURE, letterSpacing: 0.3, includeFontPadding: false },
  below: { paddingHorizontal: 16, paddingTop: 14, gap: 6 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  counts: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  count: { fontFamily: fonts.ui, fontSize: font.caption },
  log: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 26 },
  logText: { fontFamily: fonts.uiBold, fontSize: font.body },
});
