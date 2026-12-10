import { useEffect, type ReactNode } from 'react';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

export type FadeInViewProps = {
  children: ReactNode;
  /** Position in a staggered group: delay = index * stagger. */
  index?: number;
  /** Delay between items in ms (default motion.stagger, 60). */
  stagger?: number;
  /** Extra delay in ms. */
  delay?: number;
  /**
   * Scroll offset of the parent ScrollView (shared value). When given, the view waits until it
   * enters the viewport. Use on direct children of the scroll content so `onLayout` y is the
   * content offset. Without it the view animates on mount.
   */
  scrollY?: SharedValue<number>;
  /** Visible height of the scroll view (needed with `scrollY`). */
  viewportHeight?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Fades in and rises 16 dp when it appears. Shown at once when reduce motion is on. */
export function FadeInView({ children, index = 0, stagger, delay = 0, scrollY, viewportHeight = 0, style, testID }: FadeInViewProps) {
  const { motion } = useTheme();
  const reduce = useReducedMotion();
  const progress = useSharedValue(reduce ? 1 : 0);
  const layoutY = useSharedValue(-1);
  const waitForViewport = scrollY !== undefined && viewportHeight > 0;
  const totalDelay = delay + index * (stagger ?? motion.stagger);

  const duration = motion.duration.slow;
  const easing = motion.easing;

  useEffect(() => {
    if (reduce) {
      progress.set(1);
      return;
    }
    if (!waitForViewport) progress.set(withDelay(totalDelay, withTiming(1, { duration, easing })));
  }, [reduce, waitForViewport, progress, totalDelay, duration, easing]);

  useAnimatedReaction(
    () => {
      if (!scrollY || layoutY.get() < 0) return false;
      return scrollY.get() + viewportHeight > layoutY.get() + motion.enterOffset;
    },
    (visible, wasVisible) => {
      if (visible && !wasVisible && progress.get() === 0) {
        progress.set(withDelay(totalDelay, withTiming(1, { duration, easing })));
      }
    },
    [viewportHeight, totalDelay, duration],
  );

  const animated = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * motion.enterOffset }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    layoutY.set(e.nativeEvent.layout.y);
  };

  return (
    <Animated.View testID={testID} onLayout={waitForViewport ? onLayout : undefined} style={[style, animated]}>
      {children}
    </Animated.View>
  );
}
