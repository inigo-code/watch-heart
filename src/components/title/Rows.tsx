import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { TextLayoutEvent } from 'react-native';

import { Text } from '@/components/AppText';
import { Tap } from '@/components/Motion';
import { Poster } from '@/components/Film';
import { SectionLabel } from '@/components/SectionLabel';
import { warmScores } from '@/lib/titleScores';
import { font, fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import { tmdbKey } from '@/api';
import { aboutTmdb } from '@/api/tmdb';
import type { Person } from '@/api/tmdb';
import type { Title } from '@/store/types';

/**
 * Starts loading a title's page (its details, and the backdrop picture) when it's touched, so by the time the
 * tap lifts and the page opens, most of it is already here.
 */
export function warmTitle(t: Title) {
  if (t.source !== 'tmdb' || !t.sourceId) return;
  const key = tmdbKey('');
  if (key) aboutTmdb(key, t.sourceId).catch(() => {});
  // Scores and where to watch too, which the page used to start only once it had opened.
  warmScores({ source: t.source, sourceId: t.sourceId, title: t.title, year: t.year, series: t.kind !== 'movie' });
  const picture = t.backdropUrl ?? t.posterUrl;
  if (picture) Image.prefetch(picture, 'memory-disk').catch(() => {});
}

/**
 * A title's page, for TMDB titles; anything else (TVmaze, AniList, typed in) has no page yet, so it opens
 * the log form as before.
 */
export function openTitle(t: Title) {
  if (t.source === 'tmdb' && t.sourceId) router.push({ pathname: '/title/[id]', params: { id: t.sourceId, t: JSON.stringify(t) } });
  else router.push({ pathname: '/log', params: { title: JSON.stringify(t) } });
}

/** A sideways row of posters, each opening its title's page. `seen` marks the ones in your diary. Titles with no poster are left out. */
export function TitleRow({ titles, theme, seen, width = 104 }: { titles: Title[]; theme: Theme; seen?: (t: Title) => boolean; width?: number }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={rail.edge} contentContainerStyle={styles.row}>
      {titles.filter((t) => t.posterUrl).map((t) => (
        <Tap
          key={`${t.source}:${t.sourceId}`}
          onPressIn={() => warmTitle(t)}
          onPress={() => openTitle(t)}
          accessibilityRole="button"
          accessibilityLabel={`${t.title}${t.year ? `, ${t.year}` : ''}`}
          style={{ width }}
        >
          <View>
            <Poster uri={t.posterUrl} title={t.title} width={width} theme={theme} radius={6} style={seen?.(t) && styles.watched} />
            {seen?.(t) && (
              <View style={[styles.seen, { backgroundColor: theme.accent }]}>
                <Ionicons name="checkmark" size={13} color={theme.accentText} />
              </View>
            )}
          </View>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
            {t.title}
          </Text>
          {!!t.year && <Text style={[styles.sub, { color: theme.textMuted }]}>{t.year}</Text>}
        </Tap>
      ))}
    </ScrollView>
  );
}

/**
 * A chart: the top ten, each poster stepping off its place number in the marquee face, as streaming apps
 * show their top tens. The number sits behind the poster's left edge, in a quiet ink, so the posters lead.
 */
// Sixteen nudges around a circle: the rank drawn in the outline colour at each, then once in the page colour on top,
// leaves a clean hollow figure like the streaming charts' without any extra drawing library. A wash of the page colour
// over it lets the outline dim a little toward the poster's foot.
const RING = Array.from({ length: 16 }, (_, k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)] as const);
// The figures are the UI face's bold, narrowed a little, as the streaming charts' are. Its figures stand 0.73em tall
// and start 0.24em below the top of the line; the phone reports its own measure once the text is laid out. They
// never grow with the phone's text size, which would push them off their posters.
const NARROW = 0.85;
const CAP = 0.73;
const CAP_TOP = 0.24;

function OutlinedNumeral({ n, height, width, stroke, theme }: { n: number; height: number; width: number; stroke: number; theme: Theme }) {
  const size = height / CAP;
  const [capTop, setCapTop] = useState(size * CAP_TOP);
  const pad = Math.ceil(stroke * 2) + 2;
  const glyph = [ranked.number, { fontSize: size, letterSpacing: n >= 10 ? -size * 0.04 : 0 }];
  const onLayout = (e: TextLayoutEvent) => {
    const line = e.nativeEvent.lines[0];
    if (!line?.capHeight) return;
    const top = line.y + line.ascender - line.capHeight;
    if (Math.abs(top - capTop) > 0.5) setCapTop(top);
  };
  return (
    // Clipped to the poster's height (plus room for the outline), so the figure runs exactly top to foot.
    <View
      style={[ranked.numeral, { top: -pad, height: height + pad * 2, left: width * (n >= 10 ? -0.1 : -0.02), width: width * 2.6 }]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
    >
      <View style={[ranked.figure, { transform: [{ translateY: pad - capTop }, { scaleX: NARROW }] }]}>
        {RING.map(([x, y], k) => (
          <Text
            key={k}
            numberOfLines={1}
            allowFontScaling={false}
            style={[glyph, ranked.ring, { color: theme.numeral, transform: [{ translateX: x * stroke }, { translateY: y * stroke }] }]}
          >
            {n}
          </Text>
        ))}
        <Text numberOfLines={1} allowFontScaling={false} onTextLayout={onLayout} style={[glyph, { color: theme.numeralFill }]}>
          {n}
        </Text>
      </View>
      <LinearGradient colors={[`${theme.numeralFill}00`, `${theme.numeralFill}80`]} style={StyleSheet.absoluteFill} pointerEvents="none" />
    </View>
  );
}

export function RankedRow({ titles, theme, seen, width = 112 }: { titles: Title[]; theme: Theme; seen?: (t: Title) => boolean; width?: number }) {
  const height = width * 1.5;
  // Every item takes the same room: a lane before the poster where about three quarters of the figure shows, the
  // poster over the rest, then a gap. "10" starts a touch further left and slides its 0 behind the poster.
  const lane = Math.round(width * 0.72);
  const gap = Math.round(width * 0.28);
  const stroke = Math.max(1.25, width * 0.012);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={rail.edge} contentContainerStyle={[styles.row, { gap }]}>
      {titles
        .filter((t) => t.posterUrl)
        .slice(0, 10)
        .map((t, i) => (
          <View key={`${t.source}:${t.sourceId}`} style={ranked.item}>
            <OutlinedNumeral n={i + 1} height={height} width={width} stroke={stroke} theme={theme} />
            <Tap
              onPressIn={() => warmTitle(t)}
              onPress={() => openTitle(t)}
              accessibilityRole="button"
              accessibilityLabel={`Number ${i + 1}: ${t.title}${t.year ? `, ${t.year}` : ''}`}
              style={{ width, marginLeft: lane }}
            >
              {/* A watched poster is faded, so it stands on a solid page-coloured card: the number behind stays hidden. */}
              <View style={{ backgroundColor: theme.bg, borderRadius: 6 }}>
                <Poster uri={t.posterUrl} title={t.title} width={width} theme={theme} radius={6} style={seen?.(t) && styles.watched} />
                {seen?.(t) && (
                  <View style={[styles.seen, { backgroundColor: theme.accent }]}>
                    <Ionicons name="checkmark" size={13} color={theme.accentText} />
                  </View>
                )}
              </View>
              <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
                {t.title}
              </Text>
              {!!t.year && <Text style={[styles.sub, { color: theme.textMuted }]}>{t.year}</Text>}
            </Tap>
          </View>
        ))}
    </ScrollView>
  );
}

const ranked = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'flex-start' },
  // Behind the poster, which comes later and so is drawn on top.
  numeral: { position: 'absolute', overflow: 'hidden' },
  figure: { alignSelf: 'flex-start', transformOrigin: 'left top' },
  number: { fontFamily: fonts.uiBold, includeFontPadding: false },
  ring: { position: 'absolute', left: 0, right: 0, top: 0 },
});

/** A sideways row of people: photo, name, and their role (the character, or the job). */
export function PeopleRow({ people, theme }: { people: Person[]; theme: Theme }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={rail.edge} contentContainerStyle={styles.row}>
      {people.map((p, i) => (
        <Pressable
          key={`${p.id}:${i}`}
          onPress={() => router.push({ pathname: '/person/[id]', params: { id: String(p.id) } })}
          accessibilityRole="button"
          accessibilityLabel={`${p.name}${p.role ? `, ${p.role}` : ''}`}
          style={({ pressed }) => [styles.person, pressed && { opacity: 0.8 }]}
        >
          <Face uri={p.photo} name={p.name} theme={theme} size={88} />
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
            {p.name}
          </Text>
          {!!p.role && (
            <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={2}>
              {p.role}
            </Text>
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** A person's photo, or their initials when TMDB has none. */
export function Face({ uri, name, theme, size, round }: { uri: string | null; name: string; theme: Theme; size: number; round?: boolean }) {
  const style = { width: size, height: round ? size : size * 1.25, borderRadius: round ? size / 2 : 8, backgroundColor: theme.elevated };
  // A friend's photo comes through a signed link whose token changes; the photo doesn't, so it's cached under
  // the link without the token.
  if (uri)
    return <Image source={{ uri, cacheKey: uri.split('?')[0] }} cachePolicy="memory-disk" style={style} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />;
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <View style={[style, styles.initials]}>
      <Text style={[styles.initialsText, { color: theme.textMuted, fontSize: size * 0.3 }]}>{initials}</Text>
    </View>
  );
}

/** A section's heading with an optional "see all" link on the right. */
export function RowHead({ title, theme, more, onMore }: { title: string; theme: Theme; more?: string; onMore?: () => void }) {
  return (
    <View style={styles.head}>
      <SectionLabel theme={theme} style={{ flex: 1 }}>
        {title}
      </SectionLabel>
      {onMore && (
        <Pressable onPress={onMore} hitSlop={16} accessibilityRole="button" style={styles.more}>
          <Text style={[styles.moreText, { color: theme.textMuted }]}>{more ?? 'See all'}</Text>
          <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
        </Pressable>
      )}
    </View>
  );
}

/**
 * A sideways row runs to the screen's edges, past the page's 16dp margin, so the next card shows it
 * scrolls; its content starts on the margin. For rows on pages with that margin.
 */
export const rail = StyleSheet.create({ edge: { marginHorizontal: -16 } });

const styles = StyleSheet.create({
  row: { gap: 12, paddingHorizontal: 16 },
  name: { fontSize: font.footnote, fontWeight: '600', marginTop: 8, lineHeight: 18 },
  sub: { fontFamily: fonts.ui, fontSize: font.caption, marginTop: 1 },
  // Seen ones step back, so what you haven't watched stands out.
  watched: { opacity: 0.25 },
  seen: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  person: { width: 88 },
  initials: { alignItems: 'center', justifyContent: 'center' },
  initialsText: { fontFamily: fonts.display },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  moreText: { fontFamily: fonts.uiMedium, fontSize: font.footnote },
});
