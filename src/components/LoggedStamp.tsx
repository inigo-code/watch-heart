import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Animated, StyleSheet, View } from 'react-native';

import { Poster, sized } from '@/components/Film';
import { EASE } from '@/components/Motion';
import { NoteFoot, ProgrammeNote } from '@/components/ProgrammeNote';
import { useHaptic } from '@/lib/haptics';
import { dayParts } from '@/lib/dates';
import { reviewLine } from '@/lib/review';
import type { Theme } from '@/lib/theme';
import type { Entry } from '@/store/types';

// 130dp asks for the same TMDB size (w342) as the Log screen's poster, so it is already cached and never shows blank.
const POSTER = 130;

/**
 * The app's one flourish (Poster and print, DESIGN.md): the poster lifts a little and your note slides out
 * from under it, with the day, your stars and your words, then the form closes. It replaces the LOGGED
 * stamp on a ticket and keeps what that showed: the title, the day, the stars, the heart, your first line,
 * the thump under the finger, and "logged" read aloud. `onDone` must keep its identity between renders.
 * With reduced motion the form doesn't show this at all.
 */
export function LoggedStamp({ theme, entry, onDone }: { theme: Theme; entry: Entry; onDone: () => void }) {
  const [lift] = useState(() => new Animated.Value(0));
  const [slide] = useState(() => new Animated.Value(0));
  const haptic = useHaptic();
  const posterUri = entry.posterUrl ? sized(entry.posterUrl, POSTER) : null;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let wait: ReturnType<typeof setTimeout> | undefined;
    let started = false;
    const run = () => {
      if (started) return;
      started = true;
      clearTimeout(wait);
      Animated.sequence([
        Animated.timing(lift, { toValue: 1, duration: 260, easing: EASE, useNativeDriver: true }),
        Animated.timing(slide, { toValue: 1, duration: 380, easing: EASE, useNativeDriver: true }),
      ]).start(() => {
        haptic('stamp');
        timer = setTimeout(onDone, 900);
      });
    };
    // Lift a poster, not a blank card: wait for the picture, but never more than 700 ms.
    if (posterUri) {
      wait = setTimeout(run, 700);
      Image.prefetch(posterUri, 'memory-disk').then(run, run);
    } else run();
    return () => {
      started = true;
      clearTimeout(wait);
      clearTimeout(timer);
    };
  }, [lift, slide, haptic, onDone, posterUri]);

  const { day, weekday, month } = dayParts(entry.watchedOn);
  const when = entry.undated ? 'Logged, date unknown' : `Logged, ${weekday} ${day} ${month}`;
  const words = entry.spoilers ? '' : reviewLine(entry);
  const what = `${entry.title}${entry.season ? `, S${entry.season}` : ''}`;

  const rise = lift.interpolate({ inputRange: [0, 1], outputRange: [36, -6] });
  const grow = lift.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.04] });
  // The note starts tucked under the poster and slides down and out, landing a little crooked like a slip.
  const out = slide.interpolate({ inputRange: [0, 1], outputRange: [-150, 0] });
  const tilt = slide.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '1.2deg'] });

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.wrap, { backgroundColor: theme.overlay, opacity: lift }]}
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${entry.title} logged`}
    >
      <View style={styles.stack}>
        <Animated.View style={[styles.note, { opacity: slide, transform: [{ translateY: out }, { rotate: tilt }] }]}>
          <ProgrammeNote
            theme={theme}
            label={when}
            rating={entry.rating}
            liked={entry.liked}
            words={words}
            lines={3}
            foot={<NoteFoot theme={theme}>{what}</NoteFoot>}
          />
        </Animated.View>
        <Animated.View style={[styles.poster, { transform: [{ translateY: rise }, { scale: grow }] }]}>
          <Poster uri={entry.posterUrl} title={entry.title} width={POSTER} theme={theme} radius={8} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { justifyContent: 'center', padding: 24 },
  // The note's top sits just under the lifted poster, so the poster never covers its label.
  stack: { width: '100%', maxWidth: 380, alignSelf: 'center', paddingTop: POSTER * 1.5 + 8 },
  // Drawn first, so the poster sits over it while it slides out.
  note: { marginHorizontal: 10 },
  poster: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
});
