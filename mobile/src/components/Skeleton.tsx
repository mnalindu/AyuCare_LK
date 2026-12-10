import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { t } from '@/i18n';
import { createThemedStyles, useTheme } from '@/theme';

export type SkeletonProps = { width?: DimensionValue; height?: number; rounded?: number };

/** Placeholder block with a soft shimmer sweep. Static when reduce motion is on. */
export function Skeleton({ width = '100%', height = 16, rounded = 6 }: SkeletonProps) {
  const styles = useStyles();
  const { colors, motion } = useTheme();
  const reduce = useReducedMotion();
  const blockWidth = useSharedValue(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduce) {
      cancelAnimation(progress);
      progress.set(0);
      return;
    }
    progress.set(0);
    progress.set(withRepeat(withTiming(1, { duration: motion.shimmer, easing: Easing.inOut(Easing.ease) }), -1, false));
    return () => cancelAnimation(progress);
  }, [reduce, progress, motion.shimmer]);

  const sweep = useAnimatedStyle(() => {
    const w = blockWidth.get();
    return { transform: [{ translateX: -w + progress.get() * w * 2 }] };
  });

  const onLayout = (e: LayoutChangeEvent) => {
    blockWidth.set(e.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={onLayout}
      style={[styles.block, { width, height, borderRadius: rounded }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {reduce ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, sweep]} pointerEvents="none">
          <LinearGradient
            colors={[colors.transparent, colors.skeletonHighlight, colors.transparent]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

/** A card-shaped skeleton: title line, two text lines, optional badge. */
export function SkeletonCard({ lines = 2, withBadge = true }: { lines?: number; withBadge?: boolean }) {
  const styles = useStyles();
  const { radius } = useTheme();
  return (
    <View style={styles.card} accessible accessibilityLabel={t('common.loading')} accessibilityRole="progressbar">
      <Skeleton width="55%" height={18} />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '40%' : '80%'} height={14} />
      ))}
      {withBadge ? <Skeleton width={84} height={22} rounded={radius.pill} /> : null}
    </View>
  );
}

export function SkeletonList({ count = 3, lines = 2 }: { count?: number; lines?: number }) {
  const styles = useStyles();
  return (
    <View style={styles.list}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} lines={lines} />
      ))}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing }) => ({
  block: { backgroundColor: colors.skeleton, overflow: 'hidden' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  list: { gap: spacing.md },
}));
