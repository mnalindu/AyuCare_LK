import { useEffect, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme';

/** Hide the decorative SVG from screen readers on native; react-native-svg on web would pass these to the DOM. */
const SVG_HIDDEN = Platform.OS === 'web' ? {} : ({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);

/** Helper character motion (dp and ms). Durations derive from the motion tokens. */
export const AVATAR_MOTION = {
  /** Idle float distance (dp). */
  float: 2.5,
  /** One float half-cycle (ms). */
  floatHalf: 1600,
  /** Random blink gap between these two values (ms). */
  blinkMin: 4000,
  blinkMax: 6000,
  /** Eyes stay closed this long (ms). */
  blinkClosed: 120,
  /** Wave swing angle (deg) and number of swings. */
  waveAngle: 18,
  waveSwings: 3,
} as const;

export type HelperAvatarProps = {
  /** Rendered width and height (dp). */
  size: number;
  /** Plays a short hand wave (e.g. while the intro bubble shows). */
  waving?: boolean;
  testID?: string;
};

function nextBlinkDelay(): number {
  return AVATAR_MOTION.blinkMin + Math.random() * (AVATAR_MOTION.blinkMax - AVATAR_MOTION.blinkMin);
}

/**
 * Original AyuCare helper: a round friendly face with a soft teal medical cap and a simple smile.
 * Colors come from the theme so it reads in light and dark. Idle float, blink every 4–6 s and a
 * small wave on request. With reduce motion on it stays still.
 */
export function HelperAvatar({ size, waving = false, testID }: HelperAvatarProps) {
  const { colors, motion } = useTheme();
  const reduce = useReducedMotion();
  const [blinking, setBlinking] = useState(false);
  const float = useSharedValue(0);
  const wave = useSharedValue(0);

  // Idle float.
  useEffect(() => {
    if (reduce) {
      cancelAnimation(float);
      float.set(0);
      return;
    }
    const easing = Easing.inOut(Easing.sin);
    float.set(
      withRepeat(
        withSequence(
          withTiming(-AVATAR_MOTION.float, { duration: AVATAR_MOTION.floatHalf, easing }),
          withTiming(0, { duration: AVATAR_MOTION.floatHalf, easing }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(float);
  }, [reduce, float]);

  // Blink every 4–6 s.
  useEffect(() => {
    if (reduce) return;
    let open: ReturnType<typeof setTimeout> | null = null;
    let next: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      next = setTimeout(() => {
        setBlinking(true);
        open = setTimeout(() => {
          setBlinking(false);
          schedule();
        }, AVATAR_MOTION.blinkClosed);
      }, nextBlinkDelay());
    };
    schedule();
    return () => {
      if (next) clearTimeout(next);
      if (open) clearTimeout(open);
    };
  }, [reduce]);

  // Wave.
  useEffect(() => {
    if (!waving || reduce) {
      cancelAnimation(wave);
      wave.set(0);
      return;
    }
    const half = motion.duration.base;
    const swing = [
      withTiming(AVATAR_MOTION.waveAngle, { duration: half, easing: motion.easing }),
      withTiming(-AVATAR_MOTION.waveAngle / 2, { duration: half, easing: motion.easing }),
    ];
    wave.set(withSequence(withRepeat(withSequence(...swing), AVATAR_MOTION.waveSwings, false), withTiming(0, { duration: half })));
    return () => cancelAnimation(wave);
  }, [waving, reduce, wave, motion.duration.base, motion.easing]);

  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.get() }] }));
  const waveStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wave.get()}deg` }] }));

  const handSize = size * 0.34;
  const eyeRy = blinking && !reduce ? 0.6 : 4;

  return (
    <Animated.View testID={testID} pointerEvents="none" style={[{ width: size, height: size }, floatStyle]}>
      <Svg width={size} height={size} viewBox="0 0 64 64" {...SVG_HIDDEN}>
        {/* face */}
        <Circle cx={32} cy={36} r={20} fill={colors.primarySoft} stroke={colors.primary} strokeWidth={2} />
        {/* soft medical cap */}
        <Path d="M13 31 C13 17 21 11 32 11 C43 11 51 17 51 31 C45 27 39 26 32 26 C25 26 19 27 13 31 Z" fill={colors.primary} />
        <Rect x={30} y={14.5} width={4} height={9} rx={1} fill={colors.onPrimary} />
        <Rect x={27.5} y={17} width={9} height={4} rx={1} fill={colors.onPrimary} />
        {/* cheeks */}
        <Circle cx={21.5} cy={42} r={2.6} fill={colors.primary} opacity={0.18} />
        <Circle cx={42.5} cy={42} r={2.6} fill={colors.primary} opacity={0.18} />
        {/* eyes */}
        <Ellipse cx={25} cy={36} rx={2.6} ry={eyeRy} fill={colors.textStrong} />
        <Ellipse cx={39} cy={36} rx={2.6} ry={eyeRy} fill={colors.textStrong} />
        {/* smile */}
        <Path d="M25.5 44 Q32 49.5 38.5 44" stroke={colors.primary} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      </Svg>
      {waving ? (
        <Animated.View
          testID={testID ? `${testID}-hand` : undefined}
          style={[styles.hand, { width: handSize, height: handSize, right: -handSize * 0.15, bottom: size * 0.02 }, waveStyle]}
        >
          <Svg width={handSize} height={handSize} viewBox="0 0 24 24">
            <Path
              d="M7 21 C4.5 19 4 16 4.5 13 L5.5 8 C5.8 6.8 7.6 7 7.6 8.3 L7.6 11 L8.3 4.6 C8.5 3.3 10.4 3.4 10.4 4.7 L10.4 10.5 L11.1 3.6 C11.3 2.3 13.2 2.4 13.2 3.7 L13.2 10.5 L14.1 5 C14.3 3.8 16.1 4 16.1 5.2 L15.8 12 L17.6 9.9 C18.5 8.9 20 10 19.3 11.2 L15.9 17.4 C14.7 19.6 12.8 21.5 10 21.5 Z"
              fill={colors.primarySoft}
              stroke={colors.primary}
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hand: { position: 'absolute', transformOrigin: 'bottom center' },
});
