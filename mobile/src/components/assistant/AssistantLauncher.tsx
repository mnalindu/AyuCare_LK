import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSegments } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, PanResponder, Pressable, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable, AppText, GlassSurface, hasSplashPlayed } from '@/components';
import { useAssistant } from '@/features/assistant/store';
import { assistantStrings } from '@/features/assistant/strings';
import { spacing, touch, useTheme } from '@/theme';

import { ChatPanel } from './ChatPanel';
import { HelperAvatar } from './HelperAvatar';

/** Launcher circle size (dp). Also the touch target. */
export const LAUNCHER_SIZE = 60;
/** Saved side and height of the launcher. */
export const LAUNCHER_POSITION_KEY = 'ayucare.assistant.launcherPosition';
/** The intro bubble hides itself after this long (ms). */
export const INTRO_BUBBLE_MS = 6000;
/** Finger travel before a touch becomes a drag instead of a tap (dp). */
const DRAG_THRESHOLD = 6;
/** While the splash state is not passed in, check `hasSplashPlayed()` this often (ms). */
const SPLASH_POLL_MS = 200;

/**
 * Height of the bar content in `src/features/shared/GlassTabBar.tsx` (not exported there):
 * row `paddingTop: spacing.xs` + item `minHeight: touch.minSize + spacing.md`.
 * The bar adds `Math.max(insets.bottom, spacing.xs)` below this. Keep in sync with that file.
 */
export const TAB_BAR_CONTENT_HEIGHT = spacing.xs + touch.minSize + spacing.md;

export type LauncherSide = 'left' | 'right';
/** `lift` = dp above the lowest allowed position. */
export type LauncherPosition = { side: LauncherSide; lift: number };

const DEFAULT_POSITION: LauncherPosition = { side: 'right', lift: 0 };

function parsePosition(raw: string | null): LauncherPosition {
  if (!raw) return DEFAULT_POSITION;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return DEFAULT_POSITION;
    const { side, lift } = value as Record<string, unknown>;
    if ((side !== 'left' && side !== 'right') || typeof lift !== 'number' || !Number.isFinite(lift)) return DEFAULT_POSITION;
    return { side, lift: Math.max(0, lift) };
  } catch {
    return DEFAULT_POSITION;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** True on routes that show the bottom tab bar (patient and doctor `(tabs)` groups). */
export function routeHasTabBar(segments: readonly string[]): boolean {
  return segments.includes('(tabs)');
}

function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

/** Splash state from the root layout when given; otherwise follows `hasSplashPlayed()`. */
function useSplashVisible(fromLayout: boolean | undefined): boolean {
  const [played, setPlayed] = useState(() => hasSplashPlayed());
  useEffect(() => {
    if (fromLayout !== undefined || played) return;
    const timer = setInterval(() => {
      if (hasSplashPlayed()) setPlayed(true);
    }, SPLASH_POLL_MS);
    return () => clearInterval(timer);
  }, [fromLayout, played]);
  return fromLayout ?? !played;
}

export type AssistantLauncherProps = {
  /** True while the animated splash plays (passed by the root layout). */
  splashVisible?: boolean;
};

/**
 * Floating helper button, mounted once by the root layout as an overlay. Only the button takes
 * touches. Bottom-right by default, above the tab bar when one shows; drag to move, it snaps to
 * the nearest side and remembers where it was left. Hidden during the splash, while the chat is
 * open and while the keyboard is up. Also renders the chat panel overlay.
 */
export function AssistantLauncher({ splashVisible }: AssistantLauncherProps) {
  const { colors, elevation, motion, spacing: sp, radius } = useTheme();
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const segments = useSegments();
  const { isOpen, open, assistantName, hasSeenIntro, markIntroSeen, settingsReady } = useAssistant();
  const keyboardOpen = useKeyboardOpen();
  const splash = useSplashVisible(splashVisible);
  const hidden = splash || isOpen || keyboardOpen;

  // ---------- position ----------
  const [position, setPosition] = useState<LauncherPosition>(DEFAULT_POSITION);
  const [positionReady, setPositionReady] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LAUNCHER_POSITION_KEY)
      .catch(() => null)
      .then((raw) => {
        if (!active) return;
        setPosition(parsePosition(raw));
        setPositionReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const margin = sp.lg;
  const bottomInset = routeHasTabBar(segments) ? TAB_BAR_CONTENT_HEIGHT + Math.max(insets.bottom, sp.xs) : insets.bottom;
  const minY = insets.top + margin;
  const maxY = Math.max(minY, height - bottomInset - margin - LAUNCHER_SIZE);
  const leftX = insets.left + margin;
  const rightX = Math.max(leftX, width - insets.right - margin - LAUNCHER_SIZE);
  const lift = clamp(position.lift, 0, maxY - minY);
  const baseX = position.side === 'left' ? leftX : rightX;
  const baseY = maxY - lift;

  const x = useSharedValue(baseX);
  const y = useSharedValue(baseY);
  const dragging = useSharedValue(false);
  const placed = useRef(false);

  useEffect(() => {
    if (dragging.get()) return;
    if (!placed.current || reduce) {
      x.set(baseX);
      y.set(baseY);
      placed.current = positionReady;
      return;
    }
    x.set(withSpring(baseX, motion.spring));
    y.set(withSpring(baseY, motion.spring));
  }, [baseX, baseY, positionReady, reduce, motion.spring, x, y, dragging]);

  // ---------- intro bubble (once) ----------
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const introShown = useRef(false);
  useEffect(() => {
    if (introShown.current || !settingsReady || hasSeenIntro || hidden || !positionReady) return;
    introShown.current = true;
    markIntroSeen();
    setBubbleVisible(true);
  }, [settingsReady, hasSeenIntro, hidden, positionReady, markIntroSeen]);
  useEffect(() => {
    if (!bubbleVisible) return;
    const timer = setTimeout(() => setBubbleVisible(false), INTRO_BUBBLE_MS);
    return () => clearTimeout(timer);
  }, [bubbleVisible]);

  // ---------- drag ----------
  // Latest layout for the gesture callbacks (written after render, read only in callbacks).
  const latest = useSharedValue({ minY, maxY, leftX, rightX, width, spring: motion.spring, reduce });
  useEffect(() => {
    latest.set({ minY, maxY, leftX, rightX, width, spring: motion.spring, reduce });
  }, [latest, minY, maxY, leftX, rightX, width, motion.spring, reduce]);
  const start = useSharedValue({ x: 0, y: 0 });

  const [panResponder] = useState(() => {
    const wantsDrag = (_: unknown, g: { dx: number; dy: number }) => Math.abs(g.dx) > DRAG_THRESHOLD || Math.abs(g.dy) > DRAG_THRESHOLD;
    const finish = () => {
      const l = latest.get();
      const finalY = clamp(y.get(), l.minY, l.maxY);
      const side: LauncherSide = x.get() + LAUNCHER_SIZE / 2 < l.width / 2 ? 'left' : 'right';
      const finalX = side === 'left' ? l.leftX : l.rightX;
      if (l.reduce) {
        x.set(finalX);
        y.set(finalY);
      } else {
        x.set(withSpring(finalX, l.spring));
        y.set(withSpring(finalY, l.spring));
      }
      dragging.set(false);
      const next: LauncherPosition = { side, lift: l.maxY - finalY };
      setPosition(next);
      AsyncStorage.setItem(LAUNCHER_POSITION_KEY, JSON.stringify(next)).catch(() => undefined);
    };
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: wantsDrag,
      onMoveShouldSetPanResponder: wantsDrag,
      onPanResponderGrant: () => {
        dragging.set(true);
        start.set({ x: x.get(), y: y.get() });
        setBubbleVisible(false);
      },
      onPanResponderMove: (_, g) => {
        const l = latest.get();
        x.set(clamp(start.get().x + g.dx, l.leftX, l.rightX));
        y.set(clamp(start.get().y + g.dy, l.minY, l.maxY));
      },
      onPanResponderRelease: finish,
      onPanResponderTerminate: finish,
      onPanResponderTerminationRequest: () => false,
    });
  });

  // ---------- styles ----------
  const buttonStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }] }));
  const bubbleHeight = useSharedValue(0);
  const bubbleStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() - bubbleHeight.get() - sp.sm }] }));
  const onBubbleLayout = (e: LayoutChangeEvent) => bubbleHeight.set(e.nativeEvent.layout.height);

  // The chat panel is a sibling overlay rendered from here, so no app screen or layout is edited.
  const panel = <ChatPanel origin={positionReady ? { x: baseX + LAUNCHER_SIZE / 2, y: baseY + LAUNCHER_SIZE / 2 } : undefined} />;

  if (hidden || !positionReady) return panel;

  const showBubble = bubbleVisible;

  const label = assistantStrings.launcher.a11yLabel(assistantName);
  const bubbleSide = position.side === 'left' ? { left: leftX } : { right: width - rightX - LAUNCHER_SIZE };

  const onPress = () => {
    setBubbleVisible(false);
    open();
  };

  return (
    <>
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill} testID="assistant-launcher-layer">
        {showBubble ? (
          <Animated.View style={[styles.bubbleWrap, bubbleSide, { maxWidth: width - 2 * margin }, bubbleStyle]} onLayout={onBubbleLayout}>
            <Pressable
              testID="assistant-intro-bubble"
              accessibilityRole="button"
              accessibilityLabel={assistantStrings.launcher.introDismiss}
              accessibilityLiveRegion="polite"
              onPress={() => setBubbleVisible(false)}
              style={[
                styles.bubble,
                elevation.level2,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: sp.md, paddingVertical: sp.sm },
              ]}
            >
              <AppText variant="label">{assistantStrings.launcher.intro(assistantName)}</AppText>
            </Pressable>
          </Animated.View>
        ) : null}
        <Animated.View
          {...panResponder.panHandlers}
          testID="assistant-launcher"
          style={[styles.button, elevation.level2, { backgroundColor: colors.surface }, buttonStyle]}
        >
          <AnimatedPressable
            testID="assistant-launcher-button"
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={assistantStrings.launcher.a11yHint}
            haptic
            onPress={onPress}
            style={styles.press}
          >
            <GlassSurface style={[StyleSheet.absoluteFill, styles.ring]}>
              <View style={styles.center}>
                <HelperAvatar size={LAUNCHER_SIZE - sp.md} waving={showBubble} testID="assistant-avatar" />
              </View>
            </GlassSurface>
          </AnimatedPressable>
          <View pointerEvents="none" style={[styles.dot, { backgroundColor: colors.success, borderColor: colors.surface }]} />
        </Animated.View>
      </View>
      {panel}
    </>
  );
}

const DOT = spacing.md;

const styles = StyleSheet.create({
  button: { position: 'absolute', top: 0, left: 0, width: LAUNCHER_SIZE, height: LAUNCHER_SIZE, borderRadius: LAUNCHER_SIZE / 2 },
  press: { width: LAUNCHER_SIZE, height: LAUNCHER_SIZE, borderRadius: LAUNCHER_SIZE / 2 },
  ring: { borderRadius: LAUNCHER_SIZE / 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: spacing.xxs,
    right: spacing.xxs,
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: spacing.xxs,
  },
  bubbleWrap: { position: 'absolute', top: 0 },
  bubble: { borderWidth: StyleSheet.hairlineWidth },
});
