import { useEffect } from 'react';
import { Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { t } from '@/i18n';
import { palettes, useTheme } from '@/theme';

/**
 * AyuCare brand mark (original artwork): a rounded teal square with a white medical cross whose
 * lower arm grows into a leaf. Drawn on a 100 x 100 grid. The same shapes are used to render the
 * app icon, adaptive icon and native splash PNGs in `assets/images`.
 */
const VIEWBOX = '0 0 100 100';
/** Hide the decorative SVG from screen readers on native; react-native-svg on web would pass these to the DOM. */
const SVG_HIDDEN = Platform.OS === 'web' ? {} : ({ accessible: false, importantForAccessibility: 'no-hide-descendants' } as const);
const MARK_RADIUS = 24;
const ARM_WIDTH = 12;
const RIB_WIDTH = 2.4;
export const MARK_PATHS = {
  upperArm: 'M52 20 V46',
  bar: 'M28 46 H76',
  leaf: 'M46 46 V56 C44 73 56 86 78 86 C77 69 69 59 58 54 V46 Z',
  rib: 'M52 60 C57 71 64 78 73 82',
} as const;
/** Path lengths used for the stroke-draw effect (dash = length, offset length -> 0). */
const LENGTH = { upperArm: 26, bar: 48, rib: 28 } as const;

/** Brand teal stays the same in both schemes so the mark matches the launcher icon and splash. */
const BRAND = palettes.light.primary;
const ON_BRAND = palettes.light.onPrimary;

const AnimatedPath = Animated.createAnimatedComponent(Path);

export type AyuCareMarkProps = {
  size: number;
  /** 0 -> 1 draws the cross arms. Omit for a fully drawn cross. */
  armsProgress?: SharedValue<number>;
  /** 0 -> 1 fades the leaf in and draws its midrib. Omit for a fully drawn leaf. */
  leafProgress?: SharedValue<number>;
};

/** The square mark only. Decorative: the wrapper that uses it carries the accessible label. */
export function AyuCareMark({ size, armsProgress, leafProgress }: AyuCareMarkProps) {
  const upperProps = useAnimatedProps(() => ({
    strokeDashoffset: LENGTH.upperArm * (1 - (armsProgress ? armsProgress.get() : 1)),
  }));
  const barProps = useAnimatedProps(() => ({
    strokeDashoffset: LENGTH.bar * (1 - (armsProgress ? armsProgress.get() : 1)),
  }));
  const leafProps = useAnimatedProps(() => ({ opacity: leafProgress ? leafProgress.get() : 1 }));
  const ribProps = useAnimatedProps(() => ({
    strokeDashoffset: LENGTH.rib * (1 - (leafProgress ? leafProgress.get() : 1)),
  }));

  return (
    <Svg width={size} height={size} viewBox={VIEWBOX} {...SVG_HIDDEN}>
      <Rect x={0} y={0} width={100} height={100} rx={MARK_RADIUS} fill={BRAND} />
      <AnimatedPath
        d={MARK_PATHS.upperArm}
        stroke={ON_BRAND}
        strokeWidth={ARM_WIDTH}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={[LENGTH.upperArm, LENGTH.upperArm]}
        animatedProps={upperProps}
      />
      <AnimatedPath
        d={MARK_PATHS.bar}
        stroke={ON_BRAND}
        strokeWidth={ARM_WIDTH}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={[LENGTH.bar, LENGTH.bar]}
        animatedProps={barProps}
      />
      <AnimatedPath d={MARK_PATHS.leaf} fill={ON_BRAND} animatedProps={leafProps} />
      <AnimatedPath
        d={MARK_PATHS.rib}
        stroke={BRAND}
        strokeWidth={RIB_WIDTH}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={[LENGTH.rib, LENGTH.rib]}
        animatedProps={ribProps}
      />
    </Svg>
  );
}

export type WordmarkTone = 'default' | 'inverse';

export type AyuCareWordmarkProps = {
  fontSize: number;
  /** `inverse` is for the brand teal background (splash): white "Ayu", soft teal "Care". */
  tone?: WordmarkTone;
};

/** "AyuCare" in Plus Jakarta Sans 800. "Ayu" in textStrong, "Care" in primary (theme aware). */
export function AyuCareWordmark({ fontSize, tone = 'default' }: AyuCareWordmarkProps) {
  const { colors, fontFamily } = useTheme();
  const ayu = tone === 'inverse' ? ON_BRAND : colors.textStrong;
  const care = tone === 'inverse' ? palettes.light.primarySoft : colors.primary;
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={1}
      accessible={false}
      style={[styles.word, { fontFamily: fontFamily.headingExtra, fontSize, lineHeight: Math.round(fontSize * 1.25) }]}
    >
      <Text style={{ color: ayu }}>Ayu</Text>
      <Text style={{ color: care }}>Care</Text>
    </Text>
  );
}

export type AyuCareLogoProps = {
  /** Height of the mark in dp (default 48). The wordmark scales with it. */
  size?: number;
  variant?: 'mark' | 'full';
  /** Play the intro once on mount (scale in, cross draws, wordmark rises). Reduced motion: fade. */
  animated?: boolean;
  tone?: WordmarkTone;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** AyuCare logo: mark alone or mark + wordmark. */
export function AyuCareLogo({ size = 48, variant = 'full', animated = false, tone = 'default', style, testID }: AyuCareLogoProps) {
  const { motion, spacing } = useTheme();
  const reduce = useReducedMotion();
  const play = animated;
  const intro = useSharedValue(play ? 0 : 1);
  const arms = useSharedValue(play && !reduce ? 0 : 1);
  const leaf = useSharedValue(play && !reduce ? 0 : 1);
  const word = useSharedValue(play ? 0 : 1);

  const { splash, duration, spring, easing } = motion;

  useEffect(() => {
    if (!play) return;
    if (reduce) {
      const fade = withTiming(1, { duration: splash.reduced, easing });
      intro.set(fade);
      word.set(withTiming(1, { duration: splash.reduced, easing }));
      return;
    }
    intro.set(withSpring(1, spring));
    arms.set(withDelay(splash.drawDelay, withTiming(1, { duration: splash.draw, easing })));
    leaf.set(withDelay(splash.drawDelay + splash.draw / 2, withTiming(1, { duration: splash.draw, easing })));
    word.set(withDelay(splash.wordDelay, withTiming(1, { duration: duration.slow, easing })));
  }, [play, reduce, intro, arms, leaf, word, splash, duration, spring, easing]);

  const startScale = splash.startScale;
  const rise = splash.rise;
  const markStyle = useAnimatedStyle(() => {
    const p = intro.get();
    const scale = reduce ? 1 : startScale + (1 - startScale) * p;
    return { opacity: Math.min(1, p), transform: [{ scale }] };
  });
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.get(),
    transform: [{ translateY: reduce ? 0 : (1 - word.get()) * rise }],
  }));

  return (
    <View
      testID={testID}
      style={[styles.row, { gap: spacing.sm }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('brand.logoLabel')}
    >
      <Animated.View style={markStyle}>
        <AyuCareMark size={size} armsProgress={arms} leafProgress={leaf} />
      </Animated.View>
      {variant === 'full' ? (
        <Animated.View style={wordStyle}>
          <AyuCareWordmark fontSize={Math.round(size * 0.5)} tone={tone} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  word: { includeFontPadding: false },
});
