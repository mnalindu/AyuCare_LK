import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View, type DimensionValue } from 'react-native';

import { useReduceMotion } from '@/lib/hooks';
import { colors, radius, spacing } from '@/theme';

export type SkeletonProps = { width?: DimensionValue; height?: number; rounded?: number };

/** Pulsing placeholder. Static when reduce-motion is on. */
export function Skeleton({ width = '100%', height = 16, rounded = 6 }: SkeletonProps) {
  const reduce = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduce) {
      opacity.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, opacity]);

  return (
    <Animated.View
      style={[styles.block, { width, height, borderRadius: rounded, opacity }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/** A card-shaped skeleton: title line, two text lines, optional badge. */
export function SkeletonCard({ lines = 2, withBadge = true }: { lines?: number; withBadge?: boolean }) {
  return (
    <View style={styles.card} accessible accessibilityLabel="Loading" accessibilityRole="progressbar">
      <Skeleton width="55%" height={18} />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '40%' : '80%'} height={14} />
      ))}
      {withBadge ? <Skeleton width={84} height={22} rounded={radius.pill} /> : null}
    </View>
  );
}

export function SkeletonList({ count = 3, lines = 2 }: { count?: number; lines?: number }) {
  return (
    <View style={styles.list}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} lines={lines} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.skeleton },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  list: { gap: spacing.md },
});
