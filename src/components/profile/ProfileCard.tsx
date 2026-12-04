import { LinearGradient } from 'expo-linear-gradient';
import { forwardRef } from 'react';
// React Native's Image, not expo-image: see StoryCanvas (captured images must be drawn synchronously).
import { Image, StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import { CardBrand } from '@/components/BrandTitle';
import type { ProfileStats } from '@/lib/profileStats';
import { fonts } from '@/lib/theme';
import type { Favourite } from '@/settings/SettingsProvider';
import { CARD_TYPE, CardKicker } from '@/story/cardType';
import { sharp } from '@/story/export';
import { STORY_H, STORY_W } from '@/story/StoryCanvas';
import type { StoryHandle } from '@/story/StoryCanvas';
import type { Palette } from '@/story/palettes';

type Props = { name: string; bio: string; photo: string | null; favourites: Favourite[]; stats: ProfileStats; palette: Palette; year: string };

/** The profile as an Instagram story: photo, name, favourite four and the numbers. */
export const ProfileCard = forwardRef<StoryHandle, Props>(function ProfileCard({ name, bio, photo, favourites, stats, palette: p, year }, ref) {
  const numbers = [
    { value: stats.titles.movie, label: 'FILMS' },
    { value: stats.titles.tv, label: 'SERIES' },
    { value: stats.titles.anime, label: 'ANIME' },
    { value: stats.hours, label: 'HOURS' },
  ];
  // With a bio there's a line or two more to fit between the same margins, so the photo and gaps give way.
  const tight = !!bio.trim();
  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <LinearGradient colors={p.bg} style={StyleSheet.absoluteFill} />
      <CardKicker p={p}>★ ON WATCH HEART ★</CardKicker>
      <View style={[styles.photoRing, { borderColor: p.accent }, tight && styles.photoTight]}>
        {photo ? <Image source={{ uri: photo }} style={styles.photo} fadeDuration={0} resizeMethod="scale" /> : <Text allowFontScaling={false} style={[styles.initial, { color: p.text }]}>{(name.trim()[0] ?? '♥').toUpperCase()}</Text>}
      </View>
      <Text allowFontScaling={false} style={[styles.name, { color: p.text }]} numberOfLines={1}>
        {(name.trim() || 'Watch Heart').toUpperCase()}
      </Text>
      {!!bio.trim() && (
        <Text allowFontScaling={false} style={[styles.bio, { color: p.muted }]} numberOfLines={2}>
          {bio.trim()}
        </Text>
      )}

      <View style={[styles.strip, { backgroundColor: p.strip }]}>
        <View style={styles.holes}>
          {Array.from({ length: 16 }, (_, i) => (
            <View key={i} style={[styles.hole, { backgroundColor: p.bg[0] }]} />
          ))}
        </View>
        <View style={styles.favs}>
          {Array.from({ length: 4 }, (_, i) => favourites[i]).map((f, i) => (
            <View key={i} style={[styles.poster, { backgroundColor: p.card }]}>
              {f?.posterUrl ? <Image source={{ uri: sharp(f.posterUrl, 64) }} style={StyleSheet.absoluteFill} fadeDuration={0} resizeMethod="scale" /> : f ? <Text allowFontScaling={false} style={[styles.posterTitle, { color: p.muted }]}>{f.title}</Text> : null}
            </View>
          ))}
        </View>
        <View style={styles.holes}>
          {Array.from({ length: 16 }, (_, i) => (
            <View key={i} style={[styles.hole, { backgroundColor: p.bg[0] }]} />
          ))}
        </View>
      </View>
      <Text allowFontScaling={false} style={[styles.caption, { color: p.muted }]}>FAVOURITE FOUR</Text>

      <View style={[styles.numbers, tight && { marginTop: 10 }]}>
        {numbers.map((n) => (
          <View key={n.label} style={styles.number}>
            <Text allowFontScaling={false} style={[styles.value, { color: p.text }]}>{n.value}</Text>
            <Text allowFontScaling={false} style={[styles.label, { color: p.muted }]}>{n.label}</Text>
          </View>
        ))}
      </View>
      {/* Three facts that wrap whole, so a narrow line never strands one word on its own. */}
      <View style={styles.line}>
        {[`${stats.thisYear} IN ${year}`, `${stats.longestStreak}-DAY BEST STREAK`, stats.avgStars ? `${stats.avgStars}★ AVERAGE` : null]
          .filter(Boolean)
          .map((fact) => (
            <Text key={fact} allowFontScaling={false} numberOfLines={1} style={[styles.fact, { color: p.muted }]}>
              {fact}
            </Text>
          ))}
      </View>
      <View style={{ flex: 1 }} />
      <CardBrand color={p.muted} style={styles.brand} />
    </View>
  );
});

const styles = StyleSheet.create({
  // Instagram covers about 58 points at the top and 64 at the bottom with its own buttons.
  card: { width: STORY_W, height: STORY_H, overflow: 'hidden', alignItems: 'center', paddingTop: 58, paddingBottom: 70, paddingHorizontal: 22 },
  photoRing: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, marginTop: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  photoTight: { width: 68, height: 68, borderRadius: 34, marginTop: 10 },
  photo: { width: '100%', height: '100%' },
  initial: { fontFamily: fonts.display, fontSize: 50 },
  name: { fontFamily: fonts.display, fontSize: 40, letterSpacing: 1, marginTop: 10 },
  bio: { ...CARD_TYPE.body, textAlign: 'center', marginTop: 2 },
  strip: { alignSelf: 'stretch', marginHorizontal: -22, marginTop: 18, paddingVertical: 6 },
  holes: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 },
  hole: { width: 12, height: 8, borderRadius: 2 },
  favs: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  poster: { width: 64, height: 96, borderRadius: 4, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', padding: 4 },
  posterTitle: { fontFamily: fonts.display, fontSize: 12, textAlign: 'center' },
  caption: { ...CARD_TYPE.label, letterSpacing: 2.4, marginTop: 8 },
  numbers: { flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between', marginTop: 18 },
  number: { alignItems: 'center', flex: 1 },
  value: { fontFamily: fonts.display, fontSize: 36 },
  label: { ...CARD_TYPE.label },
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 4, marginTop: 12 },
  fact: { ...CARD_TYPE.label, letterSpacing: 0.6 },
  brand: { marginTop: 10 },
});
