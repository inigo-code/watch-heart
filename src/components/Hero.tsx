import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Animated, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Text } from '@/components/AppText';
import { KindBadge, Poster } from '@/components/Film';
import { formatRuntime } from '@/lib/dates';
import { font, fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import type { MediaKind } from '@/store/types';

type HeroTitle = {
  kind: MediaKind;
  title: string;
  originalTitle?: string | null;
  year: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  genres: string[];
  runtime: number | null;
  credit?: string | null;
};

/**
 * The backdrop's height below the status bar: taller than the picture's own 16:9, so more of the film shows
 * before it fades into the page, as on the big streaming apps. Pages that fill their top bar in as the backdrop
 * passes under it read this too.
 */
export const heroHeight = (width: number) => Math.round(width * 0.72);

const CREDIT_LABEL: Record<MediaKind, string> = { movie: 'Directed by', tv: 'On', anime: 'Studio' };

/**
 * The top of a title's page: its backdrop fading into the screen like the lights going down, the poster
 * in front, and the title on the marquee.
 */
export function Hero({ t, theme, topInset = 0, onPoster, scrollY, pending, children }: {
  t: HeroTitle;
  theme: Theme;
  topInset?: number;
  onPoster?: () => void;
  scrollY?: Animated.Value;
  /** The details are still on their way: their lines hold their place, so the title doesn't jump when they land. */
  pending?: boolean;
  children?: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const backdrop = t.backdropUrl ?? t.posterUrl;
  const height = heroHeight(width) + topInset;
  // A series' running time is per episode. Anime films (Spirited Away) are logged as anime but run
  // longer than any episode, so they read as a plain running time.
  const perEpisode = t.kind !== 'movie' && !!t.runtime && t.runtime < 70;
  const meta = [t.year, t.runtime ? formatRuntime(t.runtime) + (perEpisode ? ' / ep' : '') : null].filter(Boolean).join(', ');
  return (
    <View>
      <View style={{ height, backgroundColor: theme.elevated, overflow: 'hidden' }}>
        {/* The backdrop falls behind as the page scrolls over it, a little slower than the page. */}
        <Animated.View style={[StyleSheet.absoluteFill, scrollY && { transform: [{ translateY: scrollY.interpolate({ inputRange: [0, height], outputRange: [0, height * 0.35], extrapolate: 'clamp' }) }] }]}>
          {backdrop && <Image source={backdrop} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" transition={250} blurRadius={t.backdropUrl ? 0 : 18} />}
        </Animated.View>
        {/* A light shade at the top for the back button, the picture clear through the middle, then the lights go down. */}
        <LinearGradient colors={['rgba(0,0,0,0.4)', 'transparent', 'transparent', theme.bg]} locations={[0, 0.22, 0.5, 0.97]} style={StyleSheet.absoluteFill} />
        {/* The gradient can stop a fraction of a pixel short, leaving a dark row of picture across the title in Paper. */}
        <View style={[styles.seam, { backgroundColor: theme.bg }]} />
      </View>
      <View style={styles.row}>
        {onPoster ? (
          <Pressable onPress={onPoster} accessibilityRole="button" accessibilityLabel="Choose a poster" style={({ pressed }) => pressed && { opacity: 0.85 }}>
            <Poster uri={t.posterUrl} title={t.title} width={110} theme={theme} radius={6} style={[styles.poster, { borderColor: theme.border }]} />
            <View style={[styles.posterBadge, { backgroundColor: theme.accent }]}>
              <Ionicons name="images-outline" size={14} color={theme.accentText} />
            </View>
          </Pressable>
        ) : (
          <Poster uri={t.posterUrl} title={t.title} width={110} theme={theme} radius={6} style={[styles.poster, { borderColor: theme.border }]} />
        )}
        <View style={styles.info}>
          <KindBadge kind={t.kind} theme={theme} />
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={4}>
            {t.title}
          </Text>
          {!!t.originalTitle && (
            <Text style={[styles.original, { color: theme.textMuted }]} numberOfLines={1}>
              {t.originalTitle}
            </Text>
          )}
          {meta ? <Text style={[styles.meta, { color: theme.textMuted }]}>{meta}</Text> : pending && <Ghost theme={theme} width="45%" />}
          {pending && !t.credit && <Ghost theme={theme} width="70%" />}
          {!!t.credit && (
            <Text style={[styles.meta, { color: theme.textMuted }]} numberOfLines={2}>
              {CREDIT_LABEL[t.kind]} <Text style={{ color: theme.text, fontFamily: fonts.uiSemibold }}>{t.credit}</Text>
            </Text>
          )}
        </View>
      </View>
      {t.genres.length > 0 && (
        <Text style={[styles.genres, { color: theme.textMuted }]} numberOfLines={1}>
          {t.genres.slice(0, 4).join(', ')}
        </Text>
      )}
      {children}
    </View>
  );
}

/** A line of text still to come: a quiet bar the height of the line it stands for. */
function Ghost({ theme, width }: { theme: Theme; width: `${number}%` }) {
  return (
    <View accessible={false}>
      <Text style={[styles.meta, { color: 'transparent' }]}> </Text>
      <View style={[styles.ghost, { width, backgroundColor: theme.chip }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  ghost: { position: 'absolute', left: 0, top: '22%', bottom: '22%', borderRadius: 4 },
  row: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, marginTop: -84, alignItems: 'flex-end' },
  poster: { borderWidth: StyleSheet.hairlineWidth, boxShadow: '0 8px 24px rgba(0,0,0,0.5)' },
  seam: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 },
  posterBadge: { position: 'absolute', right: 6, bottom: 6, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 4, paddingBottom: 2 },
  title: { fontFamily: fonts.uiBold, fontSize: 26, lineHeight: 32, includeFontPadding: false },
  original: { fontFamily: fonts.ui, fontSize: font.footnote },
  meta: { fontFamily: fonts.ui, fontSize: font.caption },
  genres: { fontFamily: fonts.uiSemibold, fontSize: 12, paddingHorizontal: 16, marginTop: 12 },
});
