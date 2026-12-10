import { Easing } from 'react-native-reanimated';

/** Motion tokens. Every animation reads its timing from here. */
export const motion = {
  duration: { fast: 150, base: 250, slow: 400, hero: 700 },
  spring: { damping: 18, stiffness: 180 },
  easing: Easing.out(Easing.cubic),
  /** Delay between items that enter one after another. */
  stagger: 60,
  /** Pressed scale for AnimatedPressable. */
  pressScale: 0.97,
  /** Shimmer sweep for skeletons. */
  shimmer: 1200,
  /** FadeInView start offset (dp). */
  enterOffset: 16,
} as const;

export type Motion = typeof motion;
