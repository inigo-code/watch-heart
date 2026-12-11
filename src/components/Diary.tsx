import Ionicons from '@expo/vector-icons/Ionicons';
import { Image as Picture } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import { Tap } from '@/components/Motion';
import { Poster, KindBadge, Sprockets, Stars } from '@/components/Film';
import { dayParts, monthName } from '@/lib/dates';
import { KIND_COLORS, bigNumber, font, fonts, kindColor } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import type { Entry, MediaKind } from '@/store/types';
import { hasReview, reviewLine } from '@/lib/review';
import { plainProgress } from '@/lib/tracking';
import { useSettings } from '@/settings/SettingsProvider';

const NOTCH = 14;
const PAPER_PRINT = require('../../assets/ticket-paper.png');

/** Mixes `b` into `a` (both #RRGGBB) by `t`. */
function mix(a: string, b: string, t: number) {
  const c = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(c(a, i) + (c(b, i) - c(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Ticket paper, coloured by class as old Indian cinema tickets were: films on gold, series on teal, anime
 * on pink, faint enough that the card still reads as the app's own. `ink` prints the serial and the
 * engraving.
 */
export function ticketPaper(kind: MediaKind, theme: Theme) {
  return {
    paper: mix(theme.card, KIND_COLORS[kind], theme.dark ? 0.075 : 0.16),
    border: mix(theme.border, KIND_COLORS[kind], theme.dark ? 0.18 : 0.3),
    ink: kindColor(kind, theme),
    print: theme.dark ? 0.09 : 0.14,
  };
}

/** The engraved security print behind a ticket. Sits first inside the ticket, which clips it. */
export function TicketPrint({ kind, theme }: { kind: MediaKind; theme: Theme }) {
  const p = ticketPaper(kind, theme);
  return <Image source={PAPER_PRINT} style={[StyleSheet.absoluteFill, { opacity: p.print, tintColor: p.ink, width: '100%', height: '100%' }]} resizeMode="cover" pointerEvents="none" />;
}

/**
 * One diary entry as an Indian cinema ticket: paper tinted by kind with an engraved print, a stub with the
 * date, a perforated tear line with notches cut out of the edges, then the poster and what you thought of it.
 * Compact, so a month fits on a screen or two. A loved title gets a rubber stamp on the right, and a review
 * without spoilers shows its first line (Settings, Diary: Review lines on tickets).
 */
export function TicketStub({ entry, theme, onPress, onLongPress, lovedStamp = true }: {
  entry: Entry;
  theme: Theme;
  /** Without it the ticket is only shown, not a button (the stamp when you log). */
  onPress?: () => void;
  onLongPress?: () => void;
  /** Off where another stamp lands on the ticket's right (LOGGED); a small heart by the stars instead. */
  lovedStamp?: boolean;
}) {
  const { day, weekday } = dayParts(entry.watchedOn);
  const p = ticketPaper(entry.kind, theme);
  const { settings } = useSettings();
  const review = settings.ticketReview && !entry.spoilers ? reviewLine(entry) : '';
  const label = `${entry.title}, watched ${weekday} ${day}${entry.rating ? `, ${entry.rating / 2} stars` : ''}${entry.liked ? ', loved' : ''}`;
  const body = (
    <>
      <TicketPrint kind={entry.kind} theme={theme} />
      <View style={styles.stub}>
        <Text style={[styles.weekday, { color: theme.textMuted }]}>{entry.undated ? 'DATE' : weekday.toUpperCase()}</Text>
        <Text style={[styles.day, { color: theme.text }]}>{entry.undated ? '?' : day}</Text>
        {entry.rewatch && <Ionicons name="repeat" size={14} color={theme.accent} accessibilityLabel="Rewatch" />}
      </View>

      <TicketTear theme={theme} border={p.border} />

      <Poster uri={entry.posterUrl} title={entry.title} width={40} theme={theme} radius={3} />

      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {entry.title}
          {entry.year ? <Text style={[styles.year, { color: theme.textMuted }]}>{`  ${entry.year}`}</Text> : null}
        </Text>
        <View style={styles.meta}>
          <KindBadge kind={entry.kind} theme={theme} small />
          {/* "S2" once: not again when the note starts with it, and no note that only says "Season 2". */}
          {!!entry.season && !entry.progress.startsWith(`S${entry.season} `) && <Text style={[styles.progress, { color: theme.accent }]}>{`S${entry.season}`}</Text>}
          {!!entry.progress && entry.progress.trim().toLowerCase() !== `season ${entry.season}` && (
            <Text style={[styles.progress, { color: theme.textMuted }]} numberOfLines={1}>
              {plainProgress(entry.progress)}
            </Text>
          )}
        </View>
        <View style={styles.meta}>
          <Stars rating={entry.rating} size={13} color={theme.star} />
          {entry.liked && !lovedStamp && <Ionicons name="heart" size={13} color={theme.like} accessibilityLabel="Liked" />}
          {hasReview(entry) && !review && <Ionicons name="reader-outline" size={13} color={theme.textMuted} accessibilityLabel="Has a review" />}
        </View>
        {!!review && (
          <Text style={[styles.review, { color: theme.textMuted }]} numberOfLines={1}>
            {review}
          </Text>
        )}
      </View>

      {entry.liked && lovedStamp && <LovedStamp ink={p.ink} paper={p.paper} />}
    </>
  );
  const frame = [styles.ticket, { backgroundColor: p.paper, borderColor: p.border }];
  return onPress ? (
    <Tap onPress={onPress} onLongPress={onLongPress} delayLongPress={350} scale={0.98} accessibilityRole="button" accessibilityLabel={label} style={frame}>
      {body}
    </Tap>
  ) : (
    <View accessible accessibilityLabel={label} style={frame}>
      {body}
    </View>
  );
}

/**
 * One diary entry as a row (Poster and print): the day, the poster, the title and year, the kind and how far,
 * your stars, and your first line in serif. A loved title has the heart at its right, where the ticket's stamp
 * was. Everything the ticket showed is here; the ticket itself (`TicketStub`) stays for the LOGGED stamp.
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
          <LinearGradient colors={['rgba(10,8,6,0.05)', 'rgba(10,8,6,0.85)']} locations={[0.2, 1]} style={StyleSheet.absoluteFill} />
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

/**
 * A rubber stamp for a loved title: a heart in a double ring, inked a little crooked and not quite full, as a
 * cinema's stamp lands on paper. Inked in the ticket's own colour (films gold, series teal, anime pink);
 * `paper` shows between the rings.
 */
function LovedStamp({ ink, paper }: { ink: string; paper: string }) {
  return (
    <View style={[styles.loved, { borderColor: ink, backgroundColor: paper }]} accessibilityLabel="Loved">
      <View style={[styles.lovedRing, { borderColor: ink }]} />
      <Ionicons name="heart" size={15} color={ink} />
    </View>
  );
}

/** A ticket's tear line: a perforation with a notch punched out of each edge. Its ticket has 7dp of padding above and below. */
export function TicketTear({ theme, border }: { theme: Theme; border: string }) {
  return (
    <View style={styles.tear}>
      <View style={[styles.notch, styles.notchTop, { backgroundColor: theme.hole, borderColor: border }]} />
      <View style={[styles.dashes, { borderColor: border }]} />
      <View style={[styles.notch, styles.notchBottom, { backgroundColor: theme.hole, borderColor: border }]} />
    </View>
  );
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

/**
 * A month in the diary: a strip of film with the month in marquee letters, the reel number and the count.
 * month "archive" is the reel of imports without a watch date.
 */
export function ReelHeader({ month, count, theme, onShare }: { month: string; count: number; theme: Theme; onShare: () => void }) {
  const archive = month === 'archive';
  const reel = Number(month.slice(5, 7));
  return (
    <View style={[styles.reel, { backgroundColor: theme.dark ? '#000000' : theme.text }]}>
      <Sprockets color={theme.bg} count={16} hole={6} />
      <View style={styles.reelRow}>
        <View style={{ flex: 1 }}>
          <Text maxFontSizeMultiplier={1.15} style={[styles.reelMonth, { color: theme.dark ? theme.text : theme.bg }]}>{archive ? 'THE ARCHIVE' : monthName(month).toUpperCase()}</Text>
          {/* Printed fields with room between them, like a film's edge code. */}
          <View style={styles.reelFields}>
            {(archive ? ['NO WATCH DATE'] : [month.slice(0, 4), `REEL ${String(reel).padStart(2, '0')}`]).concat(`${count} ${count === 1 ? 'TITLE' : 'TITLES'}`).map((f) => (
              <Text key={f} style={[styles.reelMeta, { color: theme.accentOnDark }]}>
                {f}
              </Text>
            ))}
          </View>
        </View>
        {!archive && (
          <Pressable
            onPress={onShare}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Make a story for ${monthName(month)}`}
            style={({ pressed }) => [styles.reelShare, { borderColor: theme.accentOnDark, opacity: pressed ? 0.7 : 1 }]}
          >
            <Ionicons name="sparkles" size={14} color={theme.accentOnDark} />
            <Text style={[styles.reelShareText, { color: theme.accentOnDark }]}>STORY</Text>
          </Pressable>
        )}
      </View>
      <Sprockets color={theme.bg} count={16} hole={6} />
    </View>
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
  ticket: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, paddingVertical: 7, paddingRight: 12, gap: 10, overflow: 'hidden' },
  stub: { width: 48, alignItems: 'center', gap: 0 },
  weekday: { fontFamily: fonts.ticketBold, fontSize: 12, letterSpacing: 1 },
  day: { fontFamily: fonts.display, fontSize: 30, lineHeight: 31, includeFontPadding: false },
  tear: { alignSelf: 'stretch', width: NOTCH, alignItems: 'center', marginVertical: -7, marginLeft: -6 },
  dashes: { flex: 1, borderLeftWidth: 1.5, borderStyle: 'dashed' },
  notch: { width: NOTCH, height: NOTCH / 2, borderWidth: StyleSheet.hairlineWidth },
  notchTop: { borderBottomLeftRadius: NOTCH, borderBottomRightRadius: NOTCH, borderTopWidth: 0 },
  notchBottom: { borderTopLeftRadius: NOTCH, borderTopRightRadius: NOTCH, borderBottomWidth: 0 },
  body: { flex: 1, gap: 3 },
  title: { fontSize: font.body, fontWeight: '700', lineHeight: 19 },
  year: { fontFamily: fonts.ticket, fontSize: font.footnote, fontWeight: '400' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progress: { fontFamily: fonts.ticket, fontSize: font.caption, flexShrink: 1 },
  review: { fontSize: font.footnote, lineHeight: 17 },
  loved: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center', opacity: 0.88, transform: [{ rotate: '-14deg' }] },
  lovedRing: { position: 'absolute', top: 2.5, left: 2.5, right: 2.5, bottom: 2.5, borderRadius: 13, borderWidth: 1 },
  tileMeta: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 16, marginTop: 3 },
  reel: { paddingVertical: 6, gap: 8, borderRadius: 4, marginTop: 14 },
  reelRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 },
  reelMonth: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, letterSpacing: 2, includeFontPadding: false },
  reelFields: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  reelMeta: { fontFamily: fonts.ticketBold, fontSize: 12, letterSpacing: 1.2 },
  reelShare: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 14, minHeight: 28, paddingHorizontal: 10 },
  reelShareText: { fontFamily: fonts.ticketBold, fontSize: 12, letterSpacing: 1 },
});
