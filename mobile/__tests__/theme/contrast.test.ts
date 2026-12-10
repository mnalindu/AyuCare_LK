import { contrastRatio, darkColors, lightColors, type ColorToken, type ThemeColors } from '@/theme/palette';

const AA = 4.5;

/** [foreground, background] pairs that carry body-size text. */
const PAIRS: [ColorToken, ColorToken][] = [
  ['textStrong', 'background'],
  ['textStrong', 'surface'],
  ['textStrong', 'surfaceAlt'],
  ['textMuted', 'background'],
  ['textMuted', 'surface'],
  ['textMuted', 'surfaceAlt'],
  ['textMuted', 'neutralBg'],
  ['onPrimary', 'primary'],
  ['onDanger', 'danger'],
  ['primary', 'surface'],
  ['primary', 'background'],
  ['primary', 'primarySoft'],
  ['danger', 'surface'],
  ['success', 'successBg'],
  ['warning', 'warningBg'],
  ['danger', 'dangerBg'],
  ['info', 'infoBg'],
  ['neutral', 'neutralBg'],
  ['textStrong', 'successBg'],
  ['textStrong', 'warningBg'],
  ['textStrong', 'dangerBg'],
  ['textStrong', 'infoBg'],
  ['onInverse', 'inverseSurface'],
];

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
] as [string, ThemeColors][])('%s palette contrast', (_name, colors) => {
  it.each(PAIRS)('%s on %s meets WCAG AA', (fg, bg) => {
    expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(AA);
  });
});

describe('contrastRatio', () => {
  it('matches known values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('uses dark text on the dark-theme primary and white on the light one', () => {
    expect(lightColors.onPrimary).toBe('#FFFFFF');
    expect(contrastRatio(darkColors.onPrimary, darkColors.primary)).toBeGreaterThan(contrastRatio('#FFFFFF', darkColors.primary));
  });
});
