import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { t } from '@/i18n';
import { palettes, useTheme } from '@/theme';

import { AyuCareMark, AyuCareWordmark } from './AyuCareLogo';

/**
 * Must match app.json `expo-splash-screen`: `imageWidth` 96 and `backgroundColor` #0B6D77
 * (brand teal = light primary). `assets/images/splash-icon.png` is the mark's cross (no leaf) on a
 * transparent 100-unit square, so the first frame here (mark at startScale, leaf hidden) is
 * pixel-aligned with the native splash and hiding it causes no jump.
 */
const NATIVE_SPLASH_IMAGE_WIDTH = 96;

let playedThisLaunch = false;
/** True once the opening animation finished in this JS runtime (it plays once per cold start). */
export function hasSplashPlayed(): boolean {
  return playedThisLaunch;
}
export function markSplashPlayed(): void {
  playedThisLaunch = true;
}
/** Test helper: forget that the splash played. */
export function resetSplashPlayed(): void {
  playedThisLaunch = false;
}

export type AnimatedSplashProps = {
  /** Called once when the whole layer has faded out. */
  onFinish: () => void;
  /** Called once when the first frame is laid out (hide the native splash here). */
  onFirstFrame?: () => void;
};

/**
 * Opening animation drawn over the app. Total <= 1.8 s: mark springs 0.6 -> 1, the leaf grows and
 * its rib draws, the wordmark rises 12 dp, the tagline fades in, then the layer fades out to reveal
 * the screen underneath. Reduced motion: wordmark and tagline fade in and the layer fades out, 400 ms.
 */
export function AnimatedSplash({ onFinish, onFirstFrame }: AnimatedSplashProps) {
  const { motion, spacing, typography, fontFamily } = useTheme();
  const reduce = useReducedMotion();
  const { splash, duration, spring, easing } = motion;
  const markSize = Math.round(NATIVE_SPLASH_IMAGE_WIDTH / splash.startScale);

  const scale = useSharedValue<number>(splash.startScale);
  const leaf = useSharedValue(0);
  const word = useSharedValue(0);
  const tagline = useSharedValue(0);
  const layer = useSharedValue(1);

  const finishRef = useRef(onFinish);
  const finished = useRef(false);
  const laidOut = useRef(false);

  useEffect(() => {
    finishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    if (reduce) {
      const half = splash.reduced / 2;
      leaf.set(withTiming(1, { duration: half, easing }));
      word.set(withTiming(1, { duration: half, easing }));
      tagline.set(withTiming(1, { duration: half, easing }));
      layer.set(withDelay(half, withTiming(0, { duration: half, easing })));
    } else {
      scale.set(withSpring(1, spring));
      leaf.set(withDelay(splash.drawDelay, withTiming(1, { duration: splash.draw, easing })));
      word.set(withDelay(splash.wordDelay, withTiming(1, { duration: duration.slow, easing })));
      tagline.set(withDelay(splash.taglineDelay, withTiming(1, { duration: duration.base, easing })));
      layer.set(withDelay(splash.exitDelay, withTiming(0, { duration: duration.slow, easing })));
    }
    const timer = setTimeout(
      () => {
        if (finished.current) return;
        finished.current = true;
        finishRef.current();
      },
      reduce ? splash.reduced : splash.total,
    );
    return () => clearTimeout(timer);
    // The timeline runs once per mount; a later reduce-motion change does not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onLayout = () => {
    if (laidOut.current) return;
    laidOut.current = true;
    onFirstFrame?.();
  };

  const rise = splash.rise;
  const layerStyle = useAnimatedStyle(() => ({ opacity: layer.get() }));
  const markStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.get(),
    transform: [{ translateY: reduce ? 0 : (1 - word.get()) * rise }],
  }));
  const taglineStyle = useAnimatedStyle(() => ({ opacity: tagline.get() }));

  return (
    <Animated.View
      testID="animated-splash"
      pointerEvents="none"
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${t('brand.logoLabel')}. ${t('brand.tagline')}`}
      style={[StyleSheet.absoluteFill, styles.layer, { backgroundColor: palettes.light.primary }, layerStyle]}
    >
      <View>
        <Animated.View style={markStyle}>
          <AyuCareMark size={markSize} leafProgress={leaf} />
        </Animated.View>
        <View style={[styles.below, { paddingTop: spacing.md, gap: spacing.xs }]}>
          <Animated.View style={wordStyle}>
            <AyuCareWordmark fontSize={typography.h1.fontSize} tone="inverse" />
          </Animated.View>
          <Animated.View style={taglineStyle}>
            <Text
              allowFontScaling={false}
              style={[typography.body, { fontFamily: fontFamily.bodyMedium, color: palettes.light.onPrimary }]}
            >
              {t('brand.tagline')}
            </Text>
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { alignItems: 'center', justifyContent: 'center', zIndex: 100, elevation: 100 },
  /** Hangs under the mark so the mark stays centred exactly where the native splash drew it. */
  below: { position: 'absolute', top: '100%', left: -200, right: -200, alignItems: 'center' },
});
