import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import { fonts } from '@/lib/theme';

// The native splash: assets/splash-icon.png at 160 points on the projector black (app.json). The opening shows the
// same picture, cut in two (assets/splash/reel.png and heart.png, by scripts/splash-parts.py) so the reel can turn
// while the heart stays upright. The native splash stays up until both are on screen; `Reel`, the icon redrawn
// from plain shapes, only fills in should they be slow (its heart is close, not exact).
const REEL_ART = require('../../assets/splash/reel.png');
const HEART_ART = require('../../assets/splash/heart.png');
export const SPLASH_BG = '#0B0A0D';
const BG = SPLASH_BG;
const GOLD = '#F2B84B';
const PINK = '#FF4D6D';
const SIZE = 160;
const K = SIZE / 1024;
const DISC = 720 * K;
const HOLE = 152 * K;
const HOLE_AT = 216 * K;
const CENTRE = 216 * K;
// The heart, measured in the file: 170 × 151 from (427, 447), two round lobes (radius 47, centres 76 apart,
// so the notch is shallow) over a diamond, stretched a little sideways, that comes to the point.
const HEART = { x: (427 - 152) * K, y: (447 - 152) * K, w: 170 * K, h: 151 * K };
const LOBE = 94 * K;
// The diamond's tip sits at the bottom (150) and its top well under the notch (30).
const DIAMOND = 60 * Math.SQRT2 * K;
// The longest the app waits on its data before letting go anyway.
const WAIT_AT_MOST = 3000;
// The native splash used to fade (150 ms) off the top of this one. Android only starts that fade once the app has
// drawn a frame, so it ran later than the timer here guessed, and the reel began to spin under a still,
// half-faded copy of itself: a double image for a moment. The two look the same, so the native splash now goes
// in one frame, and the spin waits SETTLE after letting it go, by when it's long gone.
const SETTLE = 250;
// The safety net keeps Android's own fade (400 ms by default).
const NET_FADE = 450;
// The longest to wait for this one to reach the screen before letting the native splash go anyway.
const UNCOVER_AT_MOST = 1500;
// One hole's spacing: the six holes land where the next ones were, so it ends looking as it began. A whole turn in
// the same time ran six times faster, and every frame the phone dropped while the app loaded showed as a jump.
const TURN = 60;
const TURN_MS = 750;
// The heart in the picture: 200 px square round the centre of the 1024 px icon.
const HEART_BOX = 200 * K;
// Leaving: the reel and name fade into the dark first, then the dark fades into the app, so the reel never
// shows see-through over the app's screen.
const LEAVE = 380;
const MARK_OUT = 0.45;
// The longest the opening waits for the settings (it stays up until they're read, so App lock can't be skipped).
const HOLD_AT_MOST = 10000;

// Whether the native splash has gone. Until then Android holds back drawing the app's own window, and a window
// opened over it (App lock's screen is a Modal, a window of its own) left the screen plain black for a moment
// when it closed, so App lock waits for this.
let splashGone = false;
const goneListeners = new Set<() => void>();
function markSplashGone() {
  if (splashGone) return;
  splashGone = true;
  goneListeners.forEach((l) => l());
  goneListeners.clear();
}

/** Lets the native splash go (the safety net, should the opening never draw). */
export function letSplashGo() {
  SplashScreen.hideAsync()
    .catch(() => {})
    .finally(() => setTimeout(markSplashGone, NET_FADE));
}

const subscribeGone = (l: () => void) => {
  goneListeners.add(l);
  return () => {
    goneListeners.delete(l);
  };
};
const isGone = () => splashGone;

/** True once the native splash has gone. */
export function useSplashGone() {
  return useSyncExternalStore(subscribeGone, isGone, isGone);
}

/** The reel: a gold disc with six holes round a centre one, and a pink heart in the middle. */
export function Reel() {
  return (
    <View style={styles.reelBox}>
      <View style={styles.disc}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const angle = ((i * 60 - 90) * Math.PI) / 180;
          return (
            <View
              key={i}
              style={[styles.hole, { left: DISC / 2 + HOLE_AT * Math.cos(angle) - HOLE / 2, top: DISC / 2 + HOLE_AT * Math.sin(angle) - HOLE / 2 }]}
            />
          );
        })}
        <View style={styles.centre} />
        <View style={styles.heart}>
          <View style={[styles.heartPart, styles.diamond]} />
          <View style={[styles.heartPart, styles.lobe, { left: -0.5 * K }]} />
          <View style={[styles.heartPart, styles.lobe, { left: 75.5 * K }]} />
        </View>
      </View>
    </View>
  );
}

/**
 * The opening: the native splash's own picture, so the hand-over can't be seen; the reel turns one hole's
 * spacing while the heart stays upright and beats once, and the name fades in under it; then the reel and name fade into
 * the dark and the dark fades into the app. Waits for `ready` (settings and diary loaded), or 3 s at most; while `hold` (the
 * settings not read yet, so whether App lock is on isn't known) it stays up regardless, up to 10 s. With
 * reduced motion it only fades.
 */
export function SplashOverlay({ ready, hold = false }: { ready: boolean; hold?: boolean }) {
  const [spin] = useState(() => new Animated.Value(0));
  const [word] = useState(() => new Animated.Value(0));
  const [leave] = useState(() => new Animated.Value(0));
  const [probe] = useState(() => new Animated.Value(0));
  const [uncovered, setUncovered] = useState(false);
  const handedOver = useRef(false);
  const laidOut = useRef(false);
  const shown = useRef({ reel: false, heart: false });
  const [art, setArt] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [heldTooLong, setHeldTooLong] = useState(false);
  const [gone, setGone] = useState(false);
  // Reduce motion: no spin, no growing reel on the way out, only fades.
  const [still, setStill] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setHeldTooLong(true), HOLD_AT_MOST);
    return () => clearTimeout(timer);
  }, []);

  // While the native splash is up, Android draws nothing of the app. Letting it go a couple of JavaScript frames
  // after layout was too soon on phones: the native side was still putting the screen together, so the logo
  // faded out over plain black for a moment before this double appeared. A one-frame animation run by the
  // native side on this view can only finish once the view is there, so the native splash goes after that.
  // The native splash goes in one frame (the two look the same, so a cut can't be seen), and the spin waits
  // until it's surely gone, so a still copy never sits over the turning reel.
  // Waits for the view and both pictures, so the native splash never goes before the picture that replaces it.
  const handOver = () => {
    if (handedOver.current || !laidOut.current) return;
    if (!(shown.current.reel && shown.current.heart)) return;
    handedOver.current = true;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      try {
        SplashScreen.setOptions?.({ duration: 0, fade: false });
      } catch {}
      SplashScreen.hideAsync()
        .catch(() => {})
        .finally(() =>
          setTimeout(() => {
            setUncovered(true);
            markSplashGone();
          }, SETTLE),
        );
    };
    Animated.timing(probe, { toValue: 1, duration: 16, useNativeDriver: true }).start(release);
  };
  const onLayout = () => {
    if (laidOut.current) return;
    laidOut.current = true;
    handOver();
    // Pictures slow to show: let the native splash go anyway, over the redrawn reel.
    setTimeout(() => {
      shown.current = { reel: true, heart: true };
      handOver();
    }, UNCOVER_AT_MOST);
  };
  const onShown = (part: 'reel' | 'heart') => {
    shown.current[part] = true;
    if (shown.current.reel && shown.current.heart) setArt(true);
    handOver();
  };

  useEffect(() => {
    if (!uncovered) return;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduced) => {
        if (!live) return;
        setStill(reduced);
        if (reduced) {
          word.setValue(1);
          setIntroDone(true);
          return;
        }
        Animated.parallel([
          Animated.timing(spin, { toValue: 1, duration: TURN_MS, delay: 60, easing: Easing.bezier(0.45, 0, 0.2, 1), useNativeDriver: true }),
          Animated.timing(word, { toValue: 1, duration: 420, delay: 300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]).start(() => live && setIntroDone(true));
      });
    const timer = setTimeout(() => live && setTimedOut(true), WAIT_AT_MOST);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [spin, word, uncovered]);

  const leaving = introDone && (ready || timedOut) && (!hold || heldTooLong);
  useEffect(() => {
    if (!leaving) return;
    Animated.timing(leave, { toValue: 1, duration: LEAVE, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start(() => setGone(true));
  }, [leaving, leave]);

  if (gone) return null;
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${TURN}deg`] });
  // A small heartbeat as the spin settles.
  const beat = spin.interpolate({ inputRange: [0, 0.85, 0.93, 1], outputRange: [1, 1, 1.06, 1] });
  // The reel and name go first, into the dark; the dark goes after, uncovering the app.
  const markOpacity = leave.interpolate({ inputRange: [0, MARK_OUT], outputRange: [1, 0], extrapolate: 'clamp' });
  const darkOpacity = leave.interpolate({ inputRange: [MARK_OUT, 1], outputRange: [1, 0], extrapolate: 'clamp' });
  const grow = leave.interpolate({ inputRange: [0, MARK_OUT], outputRange: [1, still ? 1 : 1.08], extrapolate: 'clamp' });
  return (
    <Animated.View
      onLayout={onLayout}
      pointerEvents="none"
      style={[styles.wrap, { opacity: darkOpacity }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* The reel and the heart don't overlap (the heart sits in the empty centre), so they can fade separately. */}
      <Animated.View
        style={[styles.reelBox, { opacity: markOpacity, transform: [{ translateX: probe.interpolate({ inputRange: [0, 1], outputRange: [0, 0] }) }, { scale: grow }] }]}
      >
        {!art && (
          // Faded as one picture: Android otherwise fades each shape on its own.
          <View needsOffscreenAlphaCompositing style={StyleSheet.absoluteFill}>
            <Reel />
          </View>
        )}
        {/* Each picture is kept on the graphics chip and only moved, so turning it redraws nothing. */}
        <Animated.View renderToHardwareTextureAndroid style={[styles.art, { transform: [{ rotate }] }]}>
          <Image source={REEL_ART} style={styles.reelArt} contentFit="contain" onDisplay={() => onShown('reel')} />
        </Animated.View>
        <Animated.View renderToHardwareTextureAndroid style={[styles.art, { transform: [{ scale: beat }] }]}>
          <Image source={HEART_ART} style={styles.heartArt} contentFit="contain" onDisplay={() => onShown('heart')} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.wordWrap, { opacity: Animated.multiply(word, markOpacity), transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
        <Text style={styles.word} allowFontScaling={false}>
          WATCH <Text style={styles.heart2}>HEART</Text>
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, backgroundColor: BG, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  reelBox: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  art: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  reelArt: { width: DISC, height: DISC },
  heartArt: { width: HEART_BOX, height: HEART_BOX },
  disc: { width: DISC, height: DISC, borderRadius: DISC / 2, backgroundColor: GOLD },
  hole: { position: 'absolute', width: HOLE, height: HOLE, borderRadius: HOLE / 2, backgroundColor: BG },
  centre: { position: 'absolute', width: CENTRE, height: CENTRE, borderRadius: CENTRE / 2, left: (DISC - CENTRE) / 2, top: (DISC - CENTRE) / 2, backgroundColor: BG },
  heart: { position: 'absolute', left: HEART.x, top: HEART.y, width: HEART.w, height: HEART.h },
  heartPart: { position: 'absolute', backgroundColor: PINK },
  lobe: { top: 0, width: LOBE, height: LOBE, borderRadius: LOBE / 2 },
  diamond: { width: DIAMOND, height: DIAMOND, left: 84.5 * K - DIAMOND / 2, top: 90 * K - DIAMOND / 2, transform: [{ scaleX: 1.08 }, { rotate: '45deg' }] },
  // Below the reel, so the reel stays exactly where the native splash had it.
  wordWrap: { position: 'absolute', top: '50%', marginTop: SIZE / 2 + 4 },
  word: { fontFamily: fonts.display, fontSize: 34, letterSpacing: 3, color: '#F4EFE6' },
  heart2: { color: GOLD },
});
