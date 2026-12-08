import '@/global.css';

import { Platform } from 'react-native';

/** Island palette: deep ocean, lagoon, sunset coral, hibiscus, mango and warm sand. */
export const Palette = {
  ocean: '#0B3C49',
  deepOcean: '#062A33',
  lagoon: '#12A19C',
  turquoise: '#3CC9C1',
  seafoam: '#CFF3EE',
  coral: '#FF6F59',
  hibiscus: '#E2466D',
  mango: '#FFB238',
  sunGold: '#FFD27A',
  sand: '#F7F0E6',
  palm: '#2E8B5E',
  orchid: '#8C5FD0',
  reef: '#2F6FA3',
  white: '#FFFFFF',
} as const;

export const Colors = {
  light: {
    text: '#0F2A33',
    textSecondary: '#556B72',
    textTertiary: '#8A9A9F',
    background: '#FBF7F1',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EFE6D8',
    surfaceMuted: '#F3ECE2',
    border: 'rgba(11, 60, 73, 0.10)',
    tint: '#0E8C88',
    accent: '#F25C45',
    live: '#E2466D',
    heroStart: '#0B3C49',
    heroEnd: '#12A19C',
  },
  dark: {
    text: '#ECF6F4',
    textSecondary: '#A3BABD',
    textTertiary: '#6F8A8E',
    background: '#05161B',
    backgroundElement: '#0D242B',
    backgroundSelected: '#173942',
    surfaceMuted: '#11303A',
    border: 'rgba(207, 243, 238, 0.10)',
    tint: '#3CC9C1',
    accent: '#FF8A76',
    live: '#FF6F8E',
    heroStart: '#03141A',
    heroEnd: '#0B5A5E',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type ThemeColors = { [K in ThemeColor]: string };

/** Display face for titles; body text uses the platform system font. */
export const Display = {
  body: 'Fraunces_400Regular',
  regular: 'Fraunces_500Medium',
  semibold: 'Fraunces_600SemiBold',
  bold: 'Fraunces_700Bold',
  italic: 'Fraunces_500Medium_Italic',
} as const;

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 720;

type SessionTypeStyle = { label: string; color: string; gradient: [string, string] };

const SESSION_TYPES: Record<string, SessionTypeStyle> = {
  'Plenary Session': { label: 'Plenary', color: Palette.hibiscus, gradient: [Palette.coral, Palette.hibiscus] },
  'Tutorial Session': { label: 'Tutorial', color: '#D98A0B', gradient: [Palette.mango, Palette.coral] },
  'Invited Session': { label: 'Invited', color: Palette.lagoon, gradient: [Palette.turquoise, Palette.lagoon] },
  'Regular Session': { label: 'Regular', color: Palette.reef, gradient: ['#4A90C2', Palette.reef] },
  'RI Session': { label: 'RI', color: Palette.orchid, gradient: ['#A985E0', Palette.orchid] },
  'HT Session': { label: 'HT', color: '#E8613C', gradient: [Palette.coral, '#E8613C'] },
  Workshop: { label: 'Workshop', color: Palette.palm, gradient: ['#4FB585', Palette.palm] },
};

export function sessionTypeStyle(type: string): SessionTypeStyle {
  return SESSION_TYPES[type] ?? { label: type.replace(/ Session$/, ''), color: Palette.reef, gradient: ['#4A90C2', Palette.reef] };
}

export const SESSION_TYPE_ORDER = Object.keys(SESSION_TYPES);
