import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useTheme, type ColorToken } from '@/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type ProgressRingProps = {
  /** 0..1, or null when unknown (only the track is drawn). */
  progress: number | null;
  size?: number;
  strokeWidth?: number;
  trackColor?: ColorToken;
  color?: ColorToken;
  /** Content centered in the ring. */
  children?: ReactNode;
  accessibilityLabel?: string;
  testID?: string;
};

/** Circular progress drawn with SVG; the arc sweeps on the UI thread (instant with reduce motion). */
export function ProgressRing({
  progress,
  size = 96,
  strokeWidth = 8,
  trackColor = 'border',
  color = 'primary',
  children,
  accessibilityLabel,
  testID,
}: ProgressRingProps) {
  const { colors, motion } = useTheme();
  const reduce = useReducedMotion();
  const target = progress === null ? 0 : Math.min(1, Math.max(0, progress));
  const value = useSharedValue(reduce ? target : 0);
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;

  useEffect(() => {
    value.set(reduce ? target : withTiming(target, { duration: motion.ring, easing: motion.easing }));
  }, [target, reduce, value, motion.ring, motion.easing]);

  const arcProps = useAnimatedProps(() => ({ strokeDashoffset: circumference * (1 - value.get()) }));

  return (
    <View
      testID={testID}
      style={[styles.root, { width: size, height: size }]}
      accessible={accessibilityLabel !== undefined}
      accessibilityLabel={accessibilityLabel}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors[trackColor]} strokeWidth={strokeWidth} fill="none" />
        {progress !== null ? (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors[color]}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            animatedProps={arcProps}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' },
});
