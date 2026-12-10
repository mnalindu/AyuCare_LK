import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { t } from '@/i18n';
import { createThemedStyles, useTheme } from '@/theme';

const DOT = 8;
const ACTIVE = 22;

export type PageIndicatorProps = {
  count: number;
  index: number;
  /** White dots for use over images. */
  onImage?: boolean;
  testID?: string;
};

function Dot({ active, onImage }: { active: boolean; onImage: boolean }) {
  const styles = useStyles();
  const { colors, motion } = useTheme();
  const reduce = useReducedMotion();
  const width = useSharedValue(active ? ACTIVE : DOT);

  useEffect(() => {
    const to = active ? ACTIVE : DOT;
    width.set(reduce ? to : withTiming(to, { duration: motion.duration.base, easing: motion.easing }));
  }, [active, reduce, width, motion.duration.base, motion.easing]);

  const animated = useAnimatedStyle(() => ({ width: width.get() }));
  const color = onImage ? colors.onImage : active ? colors.primary : colors.borderStrong;
  return <Animated.View style={[styles.dot, { backgroundColor: color, opacity: onImage && !active ? 0.5 : 1 }, animated]} />;
}

/** Carousel dots; the active dot stretches. Announces "Slide n of m". */
export function PageIndicator({ count, index, onImage = false, testID = 'page-indicator' }: PageIndicatorProps) {
  const styles = useStyles();
  const current = Math.min(Math.max(index, 0), Math.max(count - 1, 0));
  return (
    <View
      testID={testID}
      style={styles.row}
      accessible
      accessibilityRole="text"
      accessibilityLabel={t('a11y.pageOf', { current: current + 1, total: count })}
    >
      {Array.from({ length: count }).map((_, i) => (
        <Dot key={i} active={i === current} onImage={onImage} />
      ))}
    </View>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs + 2 },
  dot: { height: DOT, borderRadius: DOT / 2 },
}));
