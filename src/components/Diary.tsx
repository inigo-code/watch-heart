import Ionicons from '@expo/vector-icons/Ionicons';
import { Image as Picture } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import { Tap } from '@/components/Motion';
import { Poster, KindBadge, Stars } from '@/components/Film';
import { dayParts, monthName } from '@/lib/dates';
import { bigNumber, font, fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import type { Entry } from '@/store/types';
import { hasReview, reviewLine } from '@/lib/review';
import { plainProgress } from '@/lib/tracking';
import { useSettings } from '@/settings/SettingsProvider';

/**
 * One diary entry as a row (Poster and print): the day, the poster, the title and year, the kind and how far,
 * your stars, and your first line in serif. A loved title has the heart at its right, where the ticket's stamp
 * was. Everything the ticket showed is here.
 */
export function DiaryRow({ entry, theme, onPress, onLongPress }: { entry: Entry; theme: Theme; onPress: () => void; onLongPress?: () => void }) {
  const { day, weekday } = dayParts(entry.watchedOn);
  const { settings } = useSettings();
  const review = settings.ticketReview && !entry.spoilers ? reviewLine(entry) : '';
  const label = `${entry.title}, watched ${entry.undated ? 'on a day you don’t remember' : `${weekday} ${day}`}${entry.rating ? `, ${entry.rating / 2} stars` : ''}${entry.liked ? ', loved' : ''}`;
  return (
    <Tap onPress={onPress} onLongPress={onLongPress} delayLongPress={350} scale={0.98} accessibilityRole="button" accessibilityLabel={label} style={[styles.row, { borderBottomColor: theme.border }]}>
      <View style={styles.date}>
        <Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={[styles.rowWeekday, { color: theme.textMuted }]}>{entry.undated ? 'Date' : weekday}</Text>
        <Text maxFontSizeMultiplier={1.3} style={[styles.rowDay, { color: theme.text }]}>{entry.undated ? '?' : day}</Text>
        {entry.rewatch && <Ionicons name="repeat" size={14} color={theme.accent} accessibilityLabel="Rewatch" />}
      </View>
      <Poster uri={entry.posterUrl} title={entry.title} width={46} theme={theme} radius={6} />
      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {entry.title}
          {entry.year ? <Text style={[styles.rowYear, { color: theme.textMuted }]}>{`  ${entry.year}`}</Text> : null}
        </Text>
        <View style={styles.meta}>
          <KindBadge kind={entry.kind} theme={theme} small />
          {!!entry.season && !entry.progress.startsWith(`S${entry.season} `) && <Text style={[styles.rowProgress, { color: theme.accent }]}>{`S${entry.season}`}</Text>}
          {!!entry.progress && entry.progress.trim().toLowerCase() !== `season ${entry.season}` && (
            <Text style={[styles.rowProgress, { color: theme.textMuted }]} numberOfLines={1}>
              {plainProgress(entry.progress)}
            </Text>
          )}
        </View>
        <View style={styles.meta}>
          <Stars rating={entry.rating} size={13} color={theme.star} />
          {hasReview(entry) && !review && <Ionicons name="reader-outline" size={13} color={theme.textMuted} accessibilityLabel="Has a review" />}
        </View>
        {!!review && (
          <Text style={[styles.words, { color: theme.text }]} numberOfLines={2}>
            {review}
          </Text>
        )}
      </View>
      {entry.liked && <Ionicons name="heart" size={22} color={theme.like} accessibilityLabel="Loved" style={styles.rowHeart} />}
    </Tap>
  );
}

/**
 * A month in the diary (Poster and print): the still of that month's best title, the month printed on it in
 * poster capitals, the year and count under it, and Story to share it. A month with no picture (or the
 * archive of imports without a watch date) is the same band on the card colour.
 */
export function MonthBand({ month, count, picture, theme, onShare }: { month: string; count: number; picture: string | null; theme: Theme; onShare: () => void }) {
  const archive = month === 'archive';
  const onPicture = !!picture;
  const ink = onPicture ? '#FFFFFF' : theme.text;
  const sub = onPicture ? 'rgba(255,255,255,0.86)' : theme.textMuted;
  const fields = archive ? `No watch date, ${count} ${count === 1 ? 'title' : 'titles'}` : `${month.slice(0, 4)}, ${count} ${count === 1 ? 'title' : 'titles'}`;
  return (
    <View style={[styles.band, onPicture ? styles.bandPicture : { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1, paddingTop: 10 }]}>
      {onPicture && (
        <>
          <Picture source={picture} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          {/* The words sit bottom-left, so the shade comes from the left as well as from below: white type stays
              readable on a bright picture, and the right of the picture stays clear. */}
          <LinearGradient colors={['rgba(10,8,6,0.1)', 'rgba(10,8,6,0.8)']} locations={[0.1, 1]} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(10,8,6,0.8)', 'rgba(10,8,6,0.5)', 'rgba(10,8,6,0)']} locations={[0, 0.35, 0.7]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        </>
      )}
      <View style={styles.bandRow}>
        <View style={{ flex: 1 }}>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.bandMonth, { color: ink }]}>
            {archive ? 'THE ARCHIVE' : monthName(month).toUpperCase()}
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={[styles.bandMeta, { color: sub }]}>{fields}</Text>
        </View>
        {!archive && (
          <Pressable
            onPress={onShare}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Make a story for ${monthName(month)}`}
            style={({ pressed }) => [styles.bandShare, { backgroundColor: onPicture ? '#F3EDE2' : theme.chip, opacity: pressed ? 0.8 : 1 }]}
          >
            <Ionicons name="sparkles" size={14} color={onPicture ? '#2A2118' : theme.text} />
            <Text maxFontSizeMultiplier={1.3} style={[styles.bandShareText, { color: onPicture ? '#2A2118' : theme.text }]}>Story</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** The month's picture: the backdrop (else poster) of its best title, loved first, then by stars, then newest. */
export function monthPicture(entries: Entry[]): string | null {
  const ranked = [...entries].sort((a, b) => Number(b.liked) - Number(a.liked) || b.rating - a.rating);
  const best = ranked.find((e) => e.backdropUrl) ?? ranked.find((e) => e.posterUrl);
  return best ? (best.backdropUrl ?? best.posterUrl) : null;
}

/** A poster on the wall (grid layout), with stars and a heart under it. */
export function PosterTile({ entry, theme, width, onPress }: { entry: Entry; theme: Theme; width: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={entry.title} style={({ pressed }) => [{ width, opacity: pressed ? 0.8 : 1 }]}>
      <Poster uri={entry.posterUrl} title={entry.title} width={width} theme={theme} radius={5} />
      <View style={styles.tileMeta}>
        <Stars rating={entry.rating} size={10} color={theme.star} />
        {entry.liked && <Ionicons name="heart" size={10} color={theme.like} />}
        {entry.rewatch && <Ionicons name="repeat" size={10} color={theme.textMuted} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  date: { width: 44, alignItems: 'center', paddingTop: 2, gap: 2 },
  rowWeekday: { fontFamily: fonts.uiSemibold, fontSize: 12 },
  rowDay: { ...bigNumber, fontSize: 22, lineHeight: 26 },
  rowYear: { fontFamily: fonts.ui, fontSize: font.footnote },
  rowProgress: { fontFamily: fonts.uiMedium, fontSize: font.caption, flexShrink: 1 },
  words: { fontFamily: fonts.note, fontSize: 17, lineHeight: 22, marginTop: 2 },
  rowHeart: { alignSelf: 'center' },
  bandPicture: { height: 150, backgroundColor: '#1B1815' },
  band: { borderRadius: 16, overflow: 'hidden', justifyContent: 'flex-end', marginTop: 22, marginBottom: 2 },
  bandRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 16, paddingBottom: 14 },
  bandMonth: { fontFamily: fonts.poster, fontSize: 52, lineHeight: 52, paddingTop: 6, includeFontPadding: false, letterSpacing: 0.5 },
  bandMeta: { fontFamily: fonts.uiSemibold, fontSize: 13, marginTop: 2 },
  bandShare: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, minHeight: 40, paddingHorizontal: 14 },
  bandShareText: { fontFamily: fonts.uiBold, fontSize: 14 },
  body: { flex: 1, gap: 3 },
  title: { fontSize: font.body, fontWeight: '700', lineHeight: 19 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tileMeta: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 16, marginTop: 3 },
});
