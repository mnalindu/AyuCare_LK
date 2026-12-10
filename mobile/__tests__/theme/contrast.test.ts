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

/** Flattens a `rgba(r,g,b,a)` (or opaque hex) color over an opaque `#RRGGBB` backdrop. */
function composite(top: string, under: string): string {
  if (top.startsWith('#')) return top;
  const m = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(top);
  if (!m) throw new Error(`Expected rgba(), got ${top}`);
  const alpha = Number(m[4]);
  const base = parseInt(under.slice(1), 16);
  const mix = (fg: number, bg: number) => Math.round(fg * alpha + bg * (1 - alpha));
  const channels = [mix(Number(m[1]), (base >> 16) & 255), mix(Number(m[2]), (base >> 8) & 255), mix(Number(m[3]), base & 255)];
  return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Worst case for text on photos: a pure white area of the image under the layer. */
const WHITE_PHOTO = '#FFFFFF';

/** [foreground, translucent layer, opaque backdrop] for the UI v2 surfaces (V4 to V7). */
const LAYERED_PAIRS: [ColorToken, ColorToken, ColorToken | 'photo'][] = [
  // Hero, video band and home banner copy over the full-strength scrim.
  ['onImage', 'scrim', 'photo'],
  // Branch chip and round icon buttons on the hero.
  ['onImage', 'overlay', 'photo'],
  // Glass header and glass tab bar over page content.
  ['textStrong', 'glass', 'background'],
  ['textStrong', 'glass', 'surface'],
  ['textMuted', 'glass', 'background'],
  ['textMuted', 'glass', 'surface'],
  ['primary', 'glass', 'background'],
  ['primary', 'glass', 'surface'],
];

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
] as [string, ThemeColors][])('%s palette contrast on layered surfaces', (_name, colors) => {
  it.each(LAYERED_PAIRS)('%s on %s over %s meets WCAG AA', (fg, layer, backdrop) => {
    const under = backdrop === 'photo' ? WHITE_PHOTO : colors[backdrop];
    expect(contrastRatio(colors[fg], composite(colors[layer], under))).toBeGreaterThanOrEqual(AA);
  });

  it('tab pill and chips: primary text on primarySoft, muted text on neutral chips', () => {
    expect(contrastRatio(colors.primary, colors.primarySoft)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(colors.primary, colors.primarySoftPressed)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(colors.textStrong, colors.primarySoft)).toBeGreaterThanOrEqual(AA);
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
