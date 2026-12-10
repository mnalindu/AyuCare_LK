import { useIsFocused } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText, Button, PageIndicator } from '@/components';
import type { MediaImage } from '@/config/media';
import { heroMessages, t, type HeroMessage } from '@/i18n';
import { useAppActive } from '@/lib/hooks';
import { createThemedStyles, useTheme } from '@/theme';

/**
 * Index that moves to the next slide every `intervalMs` while `running`. A manual change restarts
 * the wait for the new slide. Stops entirely when `running` is false.
 */
export function useCarouselAutoplay(count: number, intervalMs: number, running: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!running || count < 2) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), intervalMs);
    return () => clearTimeout(timer);
  }, [index, running, count, intervalMs]);
  /** Move by `delta` slides (wraps around). */
  const step = useCallback((delta: number) => setIndex((i) => (((i + delta) % count) + count) % count), [count]);
  return [index, step] as const;
}

export type HeroCarouselProps = {
  images: readonly MediaImage[];
  messages?: readonly HeroMessage[];
  /** Minimum height; the hero grows when large font scales need more room. */
  height: number;
  /** Scroll offset of the landing page, for parallax. */
  scrollY: SharedValue<number>;
  /** Space reserved at the top for the floating header. */
  topInset: number;
  onBook: () => void;
  onFindDoctor: () => void;
};

function Slide({ image }: { image: MediaImage | undefined }) {
  const styles = useStyles();
  const { motion } = useTheme();
  const reduce = useReducedMotion();
  if (!image || image.kind === 'placeholder') {
    return <View style={[StyleSheet.absoluteFill, styles.placeholder]} />;
  }
  return (
    <Image
      source={image.source}
      contentFit="cover"
      cachePolicy="memory-disk"
      transition={{ duration: reduce ? motion.duration.base : motion.hero.crossfade, effect: 'cross-dissolve' }}
      style={StyleSheet.absoluteFill}
      accessible={false}
    />
  );
}

/** Full-bleed hero: crossfading photos, Ken Burns, parallax, autoplay, swipe and slide messages. */
export function HeroCarousel({ images, messages = heroMessages, height, scrollY, topInset, onBook, onFindDoctor }: HeroCarouselProps) {
  const styles = useStyles();
  const { colors, motion } = useTheme();
  const reduce = useReducedMotion();
  const focused = useIsFocused();
  const appActive = useAppActive();
  const [touching, setTouching] = useState(false);
  const count = messages.length;
  const running = !reduce && focused && appActive && !touching;
  const [index, go] = useCarouselAutoplay(count, motion.hero.interval, running);
  const message = messages[index];

  // Ken Burns: the active image slowly zooms over its slide time.
  const zoom = useSharedValue(1);
  useEffect(() => {
    cancelAnimation(zoom);
    zoom.set(1);
    if (!reduce) zoom.set(withTiming(motion.hero.kenBurnsScale, { duration: motion.hero.interval, easing: Easing.linear }));
  }, [index, reduce, zoom, motion.hero.kenBurnsScale, motion.hero.interval]);

  const parallax = 1 - motion.hero.parallax;
  const imageStyle = useAnimatedStyle(() => {
    const y = scrollY.get();
    return {
      transform: [{ translateY: reduce || y <= 0 ? 0 : y * parallax }, { scale: zoom.get() }],
    };
  });

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderGrant: () => setTouching(true),
        onPanResponderRelease: (_e, g) => {
          setTouching(false);
          if (g.dx <= -motion.hero.swipeDistance) go(1);
          else if (g.dx >= motion.hero.swipeDistance) go(-1);
        },
        onPanResponderTerminate: () => setTouching(false),
      }),
    [go, motion.hero.swipeDistance],
  );

  const eyebrowIn = reduce ? FadeIn.duration(motion.duration.fast) : FadeIn.duration(motion.duration.slow);
  const titleIn = reduce
    ? FadeIn.duration(motion.duration.fast)
    : FadeInDown.duration(motion.duration.slow).delay(motion.hero.messageStagger);
  const subtitleIn = reduce
    ? FadeIn.duration(motion.duration.fast)
    : FadeIn.duration(motion.duration.slow).delay(motion.hero.messageStagger * 2);

  return (
    <View
      testID="hero-carousel"
      style={[styles.hero, { minHeight: height }]}
      onTouchStart={() => setTouching(true)}
      onTouchEnd={() => setTouching(false)}
      onTouchCancel={() => setTouching(false)}
      {...swipe.panHandlers}
    >
      <Animated.View style={[StyleSheet.absoluteFill, imageStyle]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Slide image={images[index % Math.max(images.length, 1)]} />
      </Animated.View>
      <LinearGradient
        pointerEvents="none"
        colors={[colors.scrim, colors.transparent]}
        style={[styles.topScrim, { height: topInset + 48 }]}
      />
      <LinearGradient pointerEvents="none" colors={[colors.transparent, colors.scrim, colors.scrim]} locations={[0, 0.55, 1]} style={styles.bottomScrim} />

      <View style={styles.content}>
        {message ? (
          <View key={index} style={styles.message} accessibilityLiveRegion="polite">
            <Animated.View entering={eyebrowIn}>
              <AppText variant="eyebrow" color="onImage">
                {message.eyebrow.toUpperCase()}
              </AppText>
            </Animated.View>
            <Animated.View entering={titleIn}>
              <AppText variant="h1" color="onImage" accessibilityRole="header" testID="hero-title">
                {message.title}
              </AppText>
            </Animated.View>
            <Animated.View entering={subtitleIn}>
              <AppText variant="body" color="onImage">
                {message.subtitle}
              </AppText>
            </Animated.View>
          </View>
        ) : null}
        <View style={styles.ctas}>
          <Button label={t('landing.cta.book')} onPress={onBook} icon="calendar-outline" testID="cta-book" />
          <Button label={t('landing.cta.findDoctor')} onPress={onFindDoctor} variant="secondary" icon="search" testID="cta-find-doctor" />
        </View>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('landing.hero.label')}
          accessibilityValue={{ text: t('a11y.pageOf', { current: index + 1, total: count }) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'increment') go(1);
            if (e.nativeEvent.actionName === 'decrement') go(-1);
          }}
        >
          <PageIndicator count={count} index={index} onImage />
        </View>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, spacing }) => ({
  hero: { width: '100%', overflow: 'hidden', backgroundColor: colors.inverseSurface },
  placeholder: { backgroundColor: colors.primaryPressed },
  topScrim: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottomScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '70%' },
  content: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: spacing.screen, paddingBottom: spacing.xl, gap: spacing.lg },
  message: { gap: spacing.sm },
  ctas: { gap: spacing.sm },
}));
