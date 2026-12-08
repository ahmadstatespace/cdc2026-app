import { LinearGradient } from 'expo-linear-gradient';
import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Mask, Path, Rect, Stop } from 'react-native-svg';

import { MaxContentWidth, Palette, Spacing } from '@/constants/theme';
import { useSky } from '@/hooks/use-sky';
import { useTheme } from '@/hooks/use-theme';

/** Retro striped sunset sun. */
export function Sun({ size = 150, opacity = 1 }: { size?: number; opacity?: number }) {
  const stripes = [0.58, 0.68, 0.77, 0.85, 0.92];
  // Unique ids: several suns can be mounted at once (web resolves ids document-wide).
  const id = useId().replace(/:/g, '');
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={{ opacity }}>
      <Defs>
        <SvgGradient id={`sun${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={Palette.sunGold} />
          <Stop offset="0.55" stopColor={Palette.mango} />
          <Stop offset="1" stopColor={Palette.coral} />
        </SvgGradient>
        <Mask id={`stripes${id}`}>
          <Rect x="0" y="0" width="100" height="100" fill="white" />
          {stripes.map((y, i) => (
            <Rect key={y} x="0" y={y * 100} width="100" height={1.6 + i * 0.9} fill="black" />
          ))}
        </Mask>
      </Defs>
      <Circle cx="50" cy="50" r="46" fill={`url(#sun${id})`} mask={`url(#stripes${id})`} />
    </Svg>
  );
}

/** Layered ocean waves that melt into the page background. */
export function Waves({ height = 46, color }: { height?: number; color: string }) {
  return (
    <Svg width="100%" height={height} viewBox="0 0 400 46" preserveAspectRatio="none">
      <Path d="M0 18 C 50 4, 100 30, 160 18 S 270 2, 330 16 S 390 26, 400 20 L400 46 L0 46 Z" fill="#FFFFFF" opacity={0.12} />
      <Path d="M0 26 C 70 12, 120 38, 200 24 S 320 12, 400 28 L400 46 L0 46 Z" fill={Palette.turquoise} opacity={0.22} />
      <Path d="M0 34 C 60 24, 140 44, 210 32 S 340 24, 400 36 L400 46 L0 46 Z" fill={color} />
    </Svg>
  );
}

// Kept to the upper-right sky so they never sit beside the title text.
const STARS = [
  [0.52, 0.06, 1.3], [0.6, 0.2, 1.0], [0.66, 0.08, 1.6], [0.72, 0.32, 0.9], [0.62, 0.42, 1.1],
  [0.8, 0.14, 1.2], [0.9, 0.04, 1.4], [0.95, 0.3, 1.0], [0.56, 0.3, 0.8], [0.86, 0.46, 0.9],
] as const;

/** Crescent moon with a soft glow. */
export function Moon({ size = 90 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <Mask id={`crescent${id}`}>
          <Rect x="0" y="0" width="100" height="100" fill="white" />
          <Circle cx="64" cy="40" r="34" fill="black" />
        </Mask>
      </Defs>
      <Circle cx="50" cy="50" r="44" fill="#FFF4D6" opacity={0.08} />
      <Circle cx="50" cy="50" r="36" fill="#FFF1C9" mask={`url(#crescent${id})`} />
    </Svg>
  );
}

/**
 * Gradient sky that follows Honolulu time: dawn pinks, daytime lagoon, golden
 * hour, sunset coral, and a starry night with a crescent moon.
 */
export function SkyBackdrop({
  sunSize,
  top,
  right,
  bodyOpacity = 1,
}: {
  sunSize: number;
  top: number;
  right: number;
  bodyOpacity?: number;
}) {
  const sky = useSky();
  return (
    <>
      <LinearGradient colors={sky.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {sky.night ? (
        <>
          <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
            {STARS.map(([x, y, r]) => (
              <Circle key={`${x}-${y}`} cx={`${x * 100}%`} cy={`${y * 100}%`} r={r} fill="#FFFFFF" opacity={0.75} />
            ))}
          </Svg>
          <View pointerEvents="none" style={[styles.sun, { top: top + 6, right: right + 18, opacity: bodyOpacity }]}>
            <Moon size={sunSize * 0.75} />
          </View>
        </>
      ) : (
        <View pointerEvents="none" style={[styles.sun, { top: top + sky.sunLow * sunSize * 0.45, right, opacity: bodyOpacity }]}>
          <Sun size={sunSize} />
        </View>
      )}
    </>
  );
}

export function Hero({
  children,
  compact = false,
  style,
}: {
  children: ReactNode;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.hero, style]}>
      <SkyBackdrop
        sunSize={compact ? 104 : 128}
        top={insets.top + (compact ? -10 : 20)}
        right={compact ? -22 : -14}
      />
      <View
        style={[
          styles.content,
          { paddingTop: insets.top + (compact ? Spacing.three : Spacing.four), paddingBottom: compact ? 30 : 46 },
        ]}>
        {children}
      </View>
      <View style={styles.waves} pointerEvents="none">
        <Waves color={theme.background} height={compact ? 30 : 46} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden' },
  sun: { position: 'absolute' },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  waves: { position: 'absolute', left: 0, right: 0, bottom: -1 },
});
