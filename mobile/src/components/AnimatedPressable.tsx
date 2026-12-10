import * as Haptics from 'expo-haptics';
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { useTheme } from '@/theme';

const APressable = Animated.createAnimatedComponent(Pressable);

export type AnimatedPressableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Light haptic tap on press. */
  haptic?: boolean;
  /** Pressed scale (default from motion tokens, 0.97). */
  pressedScale?: number;
};

/** Pressable that scales down slightly while pressed. No scale when reduce motion is on. */
export function AnimatedPressable({
  style,
  haptic = false,
  pressedScale,
  onPressIn,
  onPressOut,
  onPress,
  accessibilityRole = 'button',
  disabled,
  ...rest
}: AnimatedPressableProps) {
  const { motion } = useTheme();
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const target = pressedScale ?? motion.pressScale;

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const handlePressIn = (e: GestureResponderEvent) => {
    if (!reduce) scale.set(withSpring(target, motion.spring));
    onPressIn?.(e);
  };
  const handlePressOut = (e: GestureResponderEvent) => {
    scale.set(reduce ? 1 : withSpring(1, motion.spring));
    onPressOut?.(e);
  };
  const handlePress = (e: GestureResponderEvent) => {
    if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    onPress?.(e);
  };

  return (
    <APressable
      {...rest}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: Boolean(disabled), ...rest.accessibilityState }}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress ? handlePress : undefined}
      style={[style, animated]}
    />
  );
}
