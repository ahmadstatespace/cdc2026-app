import { StyleSheet, Text, type TextProps } from 'react-native';

import { Display, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Variant =
  | 'display'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'callout'
  | 'caption'
  | 'overline'
  | 'label';

export type AppTextProps = TextProps & {
  variant?: Variant;
  color?: ThemeColor;
  tint?: string;
};

/**
 * How far each style may grow with the iPhone's Larger Text setting: reading text
 * scales generously, display type and small labels less so they keep their layout.
 */
const MAX_SCALE: Record<Variant, number> = {
  display: 1.3,
  title: 1.4,
  heading: 1.6,
  subheading: 2,
  body: 2.2,
  callout: 2,
  caption: 1.8,
  label: 1.6,
  overline: 1.4,
};

export function AppText({ variant = 'body', color = 'text', tint, style, maxFontSizeMultiplier, ...rest }: AppTextProps) {
  const theme = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? MAX_SCALE[variant]}
      style={[styles[variant], { color: tint ?? theme[color] }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  display: { fontFamily: Display.semibold, fontSize: 40, lineHeight: 46, letterSpacing: -0.5 },
  title: { fontFamily: Display.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
  heading: { fontFamily: Display.semibold, fontSize: 21, lineHeight: 27 },
  subheading: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
  callout: { fontSize: 15, lineHeight: 21 },
  caption: { fontSize: 13, lineHeight: 18 },
  label: { fontSize: 13, lineHeight: 17, fontWeight: '600' },
  overline: { fontSize: 11.5, lineHeight: 15, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
});
