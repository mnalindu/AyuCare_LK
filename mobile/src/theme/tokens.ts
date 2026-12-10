/** "Clinical Clarity 2.0" mobile tokens. Colors come per theme from `palette.ts`. */
import { lightColors, type ColorScheme, type ThemeColors } from './palette';

/**
 * Static light palette. Kept for older code; new code reads colors from `useTheme()`
 * so it follows light and dark mode.
 */
export const colors: ThemeColors = lightColors;

/** 4/8 grid. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  screen: 16,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
  // Component aliases.
  input: 12,
  button: 12,
  card: 16,
  sheet: 24,
} as const;

export const fontFamily = {
  headingBold: 'PlusJakartaSans_700Bold',
  headingSemi: 'PlusJakartaSans_600SemiBold',
  headingExtra: 'PlusJakartaSans_800ExtraBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
} as const;

export const typography = {
  display: { fontFamily: fontFamily.headingExtra, fontSize: 34, lineHeight: 40 },
  h1: { fontFamily: fontFamily.headingBold, fontSize: 28, lineHeight: 34 },
  h2: { fontFamily: fontFamily.headingBold, fontSize: 22, lineHeight: 28 },
  h3: { fontFamily: fontFamily.headingSemi, fontSize: 18, lineHeight: 24 },
  title: { fontFamily: fontFamily.headingBold, fontSize: 24, lineHeight: 32 },
  heading: { fontFamily: fontFamily.headingBold, fontSize: 18, lineHeight: 24 },
  subheading: { fontFamily: fontFamily.headingSemi, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fontFamily.bodySemi, fontSize: 16, lineHeight: 24 },
  bodySmall: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fontFamily.bodyMedium, fontSize: 12, lineHeight: 16 },
  eyebrow: { fontFamily: fontFamily.bodySemi, fontSize: 12, lineHeight: 16, letterSpacing: 0.8 },
} as const;

export type TypographyVariant = keyof typeof typography;

type Shadow = {
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffset: { width: number; height: number };
  elevation: number;
};
export type Elevation = { level0: Shadow; level1: Shadow; level2: Shadow; level3: Shadow };

const none: Shadow = { shadowColor: '#000000', shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 };

/** Light: soft shadows. Dark: borders carry the edge, shadows stay subtle. */
export const elevations: Record<ColorScheme, Elevation> = {
  light: {
    level0: none,
    level1: { shadowColor: '#0B1729', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
    level2: { shadowColor: '#0B1729', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
    level3: { shadowColor: '#0B1729', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
  },
  dark: {
    level0: none,
    level1: { shadowColor: '#000000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
    level2: { shadowColor: '#000000', shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
    level3: { shadowColor: '#000000', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  },
};

/** Static light card shadow (legacy). */
export const shadow = { card: elevations.light.level1 } as const;

export const touch = { minSize: 48 } as const;

export const iconSize = { sm: 16, md: 20, lg: 24, xl: 28 } as const;


