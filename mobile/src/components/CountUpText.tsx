import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputProps } from 'react-native';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { typography, useTheme, type TypographyVariant } from '@/theme';

import { AppText, type AppTextColor } from './AppText';

const AnimatedInput = Animated.createAnimatedComponent(TextInput);

export type CountUpTextProps = {
  value: number;
  /** Text after the number, e.g. " min". */
  suffix?: string;
  /**
   * `firstLoad`: counts up from 0 once when mounted, later changes jump to the new value.
   * `change`: starts at the value and glides to every new value.
   */
  mode?: 'firstLoad' | 'change';
  variant?: TypographyVariant;
  color?: AppTextColor;
  /** Spoken label; defaults to the final value. */
  accessibilityLabel?: string;
  testID?: string;
};

function render(n: number, suffix: string): string {
  'worklet';
  return `${Math.round(n)}${suffix}`;
}

/**
 * Number that animates on the UI thread (no React re-render per frame). With reduce motion it is
 * plain text showing the final value; on web it is always plain text.
 */
export function CountUpText({ value, suffix = '', mode = 'firstLoad', variant = 'title', color = 'textStrong', accessibilityLabel, testID }: CountUpTextProps) {
  const reduce = useReducedMotion();
  // Web has no native `text` prop on TextInput (and gives it a fixed width): show plain text there.
  if (reduce || Platform.OS === 'web') {
    return (
      <AppText variant={variant} color={color} tabular testID={testID} accessibilityLabel={accessibilityLabel}>
        {render(value, suffix)}
      </AppText>
    );
  }
  return (
    <AnimatedCount value={value} suffix={suffix} mode={mode} variant={variant} color={color} accessibilityLabel={accessibilityLabel} testID={testID} />
  );
}

function AnimatedCount({ value, suffix, mode, variant, color, accessibilityLabel, testID }: Required<Omit<CountUpTextProps, 'accessibilityLabel' | 'testID'>> & Pick<CountUpTextProps, 'accessibilityLabel' | 'testID'>) {
  const { colors, motion } = useTheme();
  const shown = useSharedValue(mode === 'firstLoad' ? 0 : value);
  const counted = useRef(false);

  useEffect(() => {
    if (mode === 'firstLoad') {
      if (counted.current) {
        shown.set(value);
        return;
      }
      counted.current = true;
      shown.set(withTiming(value, { duration: motion.count.firstLoad, easing: motion.easing }));
      return;
    }
    shown.set(withTiming(value, { duration: motion.count.change, easing: motion.easing }));
  }, [value, mode, shown, motion.count.firstLoad, motion.count.change, motion.easing]);

  // `text` is the native prop behind TextInput's value; it is not part of the public props type.
  const animatedProps = useAnimatedProps(() => ({ text: render(shown.get(), suffix) }) as unknown as TextInputProps);

  const initial = render(mode === 'firstLoad' ? 0 : value, suffix);
  return (
    <AnimatedInput
      testID={testID}
      editable={false}
      underlineColorAndroid={colors.transparent}
      defaultValue={initial}
      animatedProps={animatedProps}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? render(value, suffix)}
      maxFontSizeMultiplier={1.4}
      style={[typography[variant], styles.input, { color: colors[color] }]}
    />
  );
}

const styles = StyleSheet.create({
  input: { padding: 0, margin: 0, fontVariant: ['tabular-nums'] },
});
