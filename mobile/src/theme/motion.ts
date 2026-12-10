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
  /** Landing hero carousel. */
  hero: {
    /** Autoplay interval per slide (ms). */
    interval: 5000,
    /** Image crossfade (ms). */
    crossfade: 600,
    /** Ken Burns end scale over one interval. */
    kenBurnsScale: 1.08,
    /** Visible speed of the hero relative to the scroll (0.4 = moves at 40%). */
    parallax: 0.4,
    /** Delay between eyebrow, title and subtitle entering (ms). */
    messageStagger: 80,
    /** Share of the window height used by the hero. */
    heightRatio: 0.7,
    /** Horizontal swipe distance that changes the slide (dp). */
    swipeDistance: 40,
  },
  /** Landing header: glass after this scroll offset (dp); logo shrinks to this scale. */
  header: { glassAt: 40, logoScale: 0.88 },
  /** Count-up numbers (doctor summary) and smooth number changes (queue position). */
  count: { firstLoad: 900, change: 400 },
  /** Progress ring sweep (ms). */
  ring: 700,
  /** Patient home hero card: rotates through this many photos. */
  homeHero: { images: 3 },
  /** Search screen: the field rises from about where the landing search sits (dp). */
  search: { fieldRise: 96 },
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
