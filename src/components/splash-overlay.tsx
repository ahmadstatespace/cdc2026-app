import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Palette } from '@/constants/theme';

import { Sun, Waves } from './hero';
import { AppText } from './ui/text';

const TOTAL_MS = 1500;

/**
 * Picks up where the native splash (sun on deep ocean) leaves off: the sun
 * rises, waves roll in, "Aloha" appears, then everything dissolves into the app.
 */
export function SplashOverlay() {
  const [done, setDone] = useState(false);
  const rise = useSharedValue(0);
  const fade = useSharedValue(1);

  useEffect(() => {
    rise.set(withTiming(1, { duration: 750, easing: Easing.out(Easing.cubic) }));
    fade.set(withDelay(1050, withTiming(0, { duration: 420 })));
    const t = setTimeout(() => setDone(true), TOTAL_MS);
    return () => clearTimeout(t);
  }, [rise, fade]);

  const container = useAnimatedStyle(() => ({ opacity: fade.get() }));
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: -36 * rise.get() }, { scale: 1 + 0.06 * rise.get() }] }));
  const waves = useAnimatedStyle(() => ({ transform: [{ translateY: 160 * (1 - rise.get()) }] }));
  const word = useAnimatedStyle(() => ({ opacity: rise.get(), transform: [{ translateY: 10 * (1 - rise.get()) }] }));

  if (done) return null;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.root, container]}>
      <Animated.View style={sun}>
        <Sun size={128} />
      </Animated.View>
      <Animated.View style={[styles.word, word]}>
        <AppText variant="display" tint="#fff">
          Aloha
        </AppText>
        <AppText variant="overline" tint="rgba(255,255,255,0.8)">
          CDC 2026 · Honolulu
        </AppText>
      </Animated.View>
      <Animated.View style={[styles.waves, waves]}>
        <Waves color={Palette.deepOcean} height={120} />
        <View style={{ height: 60, backgroundColor: Palette.deepOcean }} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: Palette.ocean, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  word: { alignItems: 'center', gap: 4, marginTop: 8 },
  waves: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
