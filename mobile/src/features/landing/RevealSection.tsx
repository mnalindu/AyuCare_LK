import { createContext, useContext, type ReactNode } from 'react';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedReaction, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { useTheme } from '@/theme';

type SectionContextValue = {
  /** 0 until the section enters the viewport, then 1. */
  inView: SharedValue<number>;
  /** Section top in scroll-content coordinates and its height. */
  top: SharedValue<number>;
  height: SharedValue<number>;
};

const SectionContext = createContext<SectionContextValue | null>(null);

export function useSectionReveal(): SectionContextValue {
  const ctx = useContext(SectionContext);
  if (!ctx) throw new Error('useSectionReveal must be used inside RevealSection');
  return ctx;
}

export type RevealSectionProps = {
  children: ReactNode;
  scrollY: SharedValue<number>;
  viewportHeight: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  onLayoutY?: (y: number) => void;
};

/**
 * A direct child of the landing scroll content. Measures its own offset and flips `inView` once on
 * the UI thread when it scrolls into view, so children (`FadeInView trigger`) can stagger in.
 */
export function RevealSection({ children, scrollY, viewportHeight, style, testID, onLayoutY }: RevealSectionProps) {
  const { motion } = useTheme();
  const inView = useSharedValue(0);
  const top = useSharedValue(-1);
  const height = useSharedValue(0);

  useAnimatedReaction(
    () => top.get() >= 0 && scrollY.get() + viewportHeight > top.get() + motion.enterOffset,
    (visible) => {
      if (visible && inView.get() === 0) inView.set(1);
    },
    [viewportHeight],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    top.set(e.nativeEvent.layout.y);
    height.set(e.nativeEvent.layout.height);
    onLayoutY?.(e.nativeEvent.layout.y);
  };

  return (
    <SectionContext.Provider value={{ inView, top, height }}>
      <Animated.View testID={testID} onLayout={onLayout} style={style}>
        {children}
      </Animated.View>
    </SectionContext.Provider>
  );
}
