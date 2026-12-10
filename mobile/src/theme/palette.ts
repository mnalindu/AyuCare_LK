/**
 * "Clinical Clarity 2.0" palettes. Two themes with the same token names.
 * Text pairs are checked for WCAG AA in `__tests__/theme/contrast.test.ts`.
 */
export type ColorScheme = 'light' | 'dark';

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderStrong: string;
  textStrong: string;
  textMuted: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  primarySoftPressed: string;
  /** Text and icons placed on `primary`. */
  onPrimary: string;
  accent: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  dangerPressed: string;
  /** Text and icons placed on `danger`. */
  onDanger: string;
  info: string;
  infoBg: string;
  neutral: string;
  neutralBg: string;
  skeleton: string;
  skeletonHighlight: string;
  glass: string;
  glassBorder: string;
  scrim: string;
  overlay: string;
  /** High-contrast banner surface (offline banner). */
  inverseSurface: string;
  onInverse: string;
  /** Text placed on top of photos under the scrim. */
  onImage: string;
  transparent: string;
  // Legacy names kept so older screens keep compiling. Same values as their new names.
  canvas: string;
  primaryDark: string;
  textOnPrimary: string;
  navy: string;
};

export type ColorToken = keyof ThemeColors;

export const lightColors: ThemeColors = {
  background: '#F6F8FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF3F8',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  textStrong: '#0F1B2D',
  textMuted: '#526176',
  primary: '#0B6D77',
  primaryPressed: '#09565E',
  primarySoft: '#E3F3F4',
  primarySoftPressed: '#D0E9EB',
  onPrimary: '#FFFFFF',
  accent: '#1F4FD1',
  success: '#167347',
  successBg: '#E9F7EE',
  warning: '#A15C07',
  warningBg: '#FFF5E2',
  danger: '#B42318',
  dangerBg: '#FFF0EE',
  dangerPressed: '#8F1C13',
  onDanger: '#FFFFFF',
  info: '#0369A1',
  infoBg: '#E0F2FE',
  neutral: '#475569',
  neutralBg: '#F1F5F9',
  skeleton: '#E7ECF2',
  skeletonHighlight: 'rgba(255,255,255,0.7)',
  glass: 'rgba(255,255,255,0.72)',
  glassBorder: 'rgba(15,27,45,0.08)',
  scrim: 'rgba(6,12,22,0.55)',
  overlay: 'rgba(6,12,22,0.45)',
  inverseSurface: '#0B1729',
  onInverse: '#FFFFFF',
  onImage: '#FFFFFF',
  transparent: 'transparent',
  canvas: '#F6F8FB',
  primaryDark: '#09565E',
  textOnPrimary: '#FFFFFF',
  navy: '#0B1729',
};

export const darkColors: ThemeColors = {
  background: '#0A111D',
  surface: '#111A2A',
  surfaceAlt: '#172338',
  border: '#22314A',
  borderStrong: '#34476A',
  textStrong: '#EAF0F8',
  textMuted: '#9AA9BE',
  primary: '#2BB3BE',
  primaryPressed: '#1F9AA4',
  primarySoft: '#0F2E33',
  primarySoftPressed: '#143D44',
  onPrimary: '#0A111D',
  accent: '#7C9BFF',
  success: '#4CC38A',
  successBg: '#0F2A1E',
  warning: '#F0B45B',
  warningBg: '#2E2210',
  danger: '#F2786B',
  dangerBg: '#331614',
  dangerPressed: '#D9655A',
  onDanger: '#0A111D',
  info: '#5BB8F0',
  infoBg: '#0E2533',
  neutral: '#A3B1C4',
  neutralBg: '#172338',
  skeleton: '#1A2639',
  skeletonHighlight: 'rgba(255,255,255,0.08)',
  glass: 'rgba(10,17,29,0.62)',
  glassBorder: 'rgba(255,255,255,0.08)',
  scrim: 'rgba(0,0,0,0.6)',
  overlay: 'rgba(0,0,0,0.6)',
  inverseSurface: '#EAF0F8',
  onInverse: '#0A111D',
  onImage: '#FFFFFF',
  transparent: 'transparent',
  canvas: '#0A111D',
  primaryDark: '#1F9AA4',
  textOnPrimary: '#0A111D',
  navy: '#EAF0F8',
};

export const palettes: Record<ColorScheme, ThemeColors> = { light: lightColors, dark: darkColors };

/** WCAG relative luminance of an opaque `#RRGGBB` color. */
export function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m?.[1]) throw new Error(`Expected #RRGGBB, got ${hex}`);
  const n = parseInt(m[1], 16);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG contrast ratio between two opaque colors (1..21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
