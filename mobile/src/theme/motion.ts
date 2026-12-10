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
  /** Logo intro and opening splash timeline (ms from start). Full run <= 1.8 s. */
  splash: {
    drawDelay: 250,
    draw: 550,
    wordDelay: 750,
    taglineDelay: 1050,
    exitDelay: 1400,
    total: 1800,
    /** Reduced motion: a plain fade in and out. */
    reduced: 400,
    /** Mark start scale (0.6 -> 1). */
    startScale: 0.6,
    /** Wordmark rise distance (dp). */
    rise: 12,
  },
} as const;

export type Motion = typeof motion;
