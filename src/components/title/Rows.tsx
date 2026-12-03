import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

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
// over it lets the outline glow at the top and fade away toward the poster's foot.
const RING = Array.from({ length: 16 }, (_, k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)] as const);

function OutlinedNumeral({ n, size, stroke, theme }: { n: number; size: number; stroke: number; theme: Theme }) {
  const glyph = [ranked.number, { fontSize: size, lineHeight: size, letterSpacing: n >= 10 ? -size * 0.05 : -2 }];
  return (
    <View style={ranked.numeral}>
      {RING.map(([x, y], k) => (
        <Text
          key={k}
          numberOfLines={1}
          style={[glyph, ranked.ring, { color: theme.numeral, transform: [{ translateX: x * stroke }, { translateY: y * stroke }] }]}
        >
          {n}
        </Text>
      ))}
      <Text numberOfLines={1} style={[glyph, { color: theme.numeralFill }]}>
        {n}
      </Text>
      <LinearGradient
        colors={[`${theme.numeralFill}00`, `${theme.numeralFill}D0`]}
        locations={[0.2, 0.85]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
    </View>
  );
}

export function RankedRow({ titles, theme, seen, width = 112 }: { titles: Title[]; theme: Theme; seen?: (t: Title) => boolean; width?: number }) {
  const height = width * 1.5;
  // Each rank has a fixed lane before its poster, so the posters keep an even rhythm. "10" gets a wider lane with its
  // figures closed up a little, so both outlines stay whole.
  const lane = Math.round(width * 0.46);
  const wideLane = Math.round(width * 0.9);
  const size = height * 0.92;
  const stroke = Math.max(1.5, width * 0.016);
  // Every number is pinned by its right edge, a fixed bit behind its poster, so each one tucks under the same way
  // whatever the figure's width, as on the streaming charts. The box runs wide to the left so a figure never clips.
  const tuck = Math.round(width * 0.16);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={rail.edge} contentContainerStyle={[styles.row, { gap: 8 }]}>
      {titles
        .filter((t) => t.posterUrl)
        .slice(0, 10)
        .map((t, i) => (
          <View key={`${t.source}:${t.sourceId}`} style={ranked.item}>
            <View
              style={[ranked.numberBox, { height, left: -width, width: width + (i + 1 >= 10 ? wideLane : lane) + tuck }]}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              <OutlinedNumeral n={i + 1} size={size} stroke={stroke} theme={theme} />
            </View>
            <Tap
              onPressIn={() => warmTitle(t)}
              onPress={() => openTitle(t)}
              accessibilityRole="button"
              accessibilityLabel={`Number ${i + 1}: ${t.title}${t.year ? `, ${t.year}` : ''}`}
              style={{ width, marginLeft: i + 1 >= 10 ? wideLane : lane }}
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
  // Behind the poster (which comes later, so it is drawn on top), from the lane's left edge.
  numberBox: { position: 'absolute', top: 0, justifyContent: 'flex-end', alignItems: 'flex-end' },
  // Bebas Neue's figures sit high in their line: nudged down so they stand on the poster's foot.
  numeral: { marginBottom: -10 },
  number: { fontFamily: fonts.display, includeFontPadding: false, letterSpacing: -2 },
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
