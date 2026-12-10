/** "Clinical Clarity" mobile tokens. Mirrors the staff web portal. */
export const colors = {
  primary: '#0B6D77',
  primaryDark: '#09565E',
  primarySoft: '#E6F3F4',
  navy: '#0B1729',
  canvas: '#F6F8FB',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  textStrong: '#14253A',
  textMuted: '#526176',
  textOnPrimary: '#FFFFFF',
  success: '#167347',
  successBg: '#E9F7EE',
  warning: '#A15C07',
  warningBg: '#FFF5E2',
  danger: '#B42318',
  dangerBg: '#FFF0EE',
  info: '#0369A1',
  infoBg: '#E0F2FE',
  neutral: '#475569',
  neutralBg: '#F1F5F9',
  skeleton: '#E7ECF2',
  overlay: 'rgba(11, 23, 41, 0.45)',
  transparent: 'transparent',
} as const;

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
  input: 10,
  button: 10,
  card: 12,
  sheet: 20,
  pill: 999,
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
  display: { fontFamily: fontFamily.headingExtra, fontSize: 40, lineHeight: 48 },
  title: { fontFamily: fontFamily.headingBold, fontSize: 24, lineHeight: 32 },
  heading: { fontFamily: fontFamily.headingBold, fontSize: 18, lineHeight: 26 },
  subheading: { fontFamily: fontFamily.headingSemi, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fontFamily.bodySemi, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fontFamily.bodyMedium, fontSize: 12, lineHeight: 16 },
} as const;

export type TypographyVariant = keyof typeof typography;

export const shadow = {
  card: {
    shadowColor: '#0B1729',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
} as const;

export const touch = { minSize: 48 } as const;

export const theme = { colors, spacing, radius, typography, shadow, fontFamily, touch } as const;
export type Theme = typeof theme;
