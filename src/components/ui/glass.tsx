import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable, type GlassColorScheme } from 'expo-glass-effect';
import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type ColorValue, type StyleProp, type ViewStyle } from 'react-native';

function detectGlass(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    // Both checks: the first is iOS 26 + an Xcode 26 binary, the second guards early iOS 26 betas that crash.
    return isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
}

/**
 * True when iOS 26 Liquid Glass can render. `expo-glass-effect` ships in Expo Go, so this is
 * also true there on an iOS 26 iPhone. It is false on older iOS, Android and web, where
 * every glass surface falls back to the app's existing tinted styling.
 */
export const GLASS = detectGlass();

/**
 * A Liquid Glass surface on iOS 26+, or a plain View with `fallbackStyle` everywhere else.
 *
 * - `capsule` measures the height and rounds to a true pill, so it stays a capsule when
 *   Larger Text makes it taller (glass corners take a fixed radius, not 999).
 * - Keep opacity at 1 on the glass and its parents; Apple's glass stops rendering when faded.
 */
export function GlassSurface({
  children,
  style,
  fallbackStyle,
  glassStyle,
  tintColor,
  interactive = false,
  variant = 'regular',
  scheme = 'auto',
  capsule = false,
}: {
  children?: ReactNode;
  /** Shared layout: padding, radius, flex. Applied on every platform. */
  style?: StyleProp<ViewStyle>;
  /** Background and border used when glass isn't available. */
  fallbackStyle?: StyleProp<ViewStyle>;
  /** Extra style only when glass renders. */
  glassStyle?: StyleProp<ViewStyle>;
  tintColor?: ColorValue;
  interactive?: boolean;
  variant?: 'regular' | 'clear';
  /** Force light or dark glass, e.g. dark over the sky band so white labels stay legible. */
  scheme?: GlassColorScheme;
  capsule?: boolean;
}) {
  const [height, setHeight] = useState(0);
  if (!GLASS) return <View style={[style, fallbackStyle]}>{children}</View>;
  return (
    <GlassView
      glassEffectStyle={variant}
      tintColor={tintColor}
      isInteractive={interactive}
      colorScheme={scheme}
      onLayout={capsule ? (e) => setHeight(Math.round(e.nativeEvent.layout.height)) : undefined}
      style={[style, glassStyle, capsule && { borderRadius: height > 0 ? height / 2 : 16 }]}>
      {children}
    </GlassView>
  );
}

export const glassStyles = StyleSheet.create({
  /** Removes the borders the fallback uses; glass draws its own edge highlight. */
  noBorder: { borderWidth: 0 },
});
