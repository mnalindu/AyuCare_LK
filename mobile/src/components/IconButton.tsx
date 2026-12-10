import Ionicons from '@expo/vector-icons/Ionicons';
import type { StyleProp, ViewStyle } from 'react-native';

import { createThemedStyles, useTheme, type ThemeColors } from '@/theme';

import { AnimatedPressable } from './AnimatedPressable';
import type { IconName } from './Button';

export type IconButtonVariant = 'plain' | 'tonal' | 'filled' | 'glass' | 'onImage';

export type IconButtonProps = {
  icon: IconName;
  /** Required: icon buttons have no visible text. */
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  variant?: IconButtonVariant;
  /** Visual size of the circle; the touch target is always at least 48. */
  size?: number;
  disabled?: boolean;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

function iconColor(c: ThemeColors, variant: IconButtonVariant): string {
  if (variant === 'filled') return c.onPrimary;
  if (variant === 'onImage') return c.onImage;
  if (variant === 'plain') return c.textStrong;
  return c.primary;
}

/** Round icon-only button with a 48 dp touch target. */
export function IconButton({
  icon,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  variant = 'plain',
  size = 48,
  disabled = false,
  haptic = false,
  style,
  testID,
}: IconButtonProps) {
  const styles = useStyles();
  const { colors, touch, iconSize } = useTheme();
  const hit = Math.max(0, (touch.minSize - size) / 2);
  return (
    <AnimatedPressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      haptic={haptic}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      hitSlop={hit}
      style={[styles.base, styles[variant], { width: size, height: size, borderRadius: size / 2 }, disabled ? styles.disabled : null, style]}
    >
      <Ionicons name={icon} size={size >= 44 ? iconSize.md + 2 : iconSize.md} color={iconColor(colors, variant)} />
    </AnimatedPressable>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  base: { alignItems: 'center', justifyContent: 'center' },
  plain: { backgroundColor: colors.transparent },
  tonal: { backgroundColor: colors.primarySoft },
  filled: { backgroundColor: colors.primary },
  glass: { backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.glassBorder },
  onImage: { backgroundColor: colors.scrim },
  disabled: { opacity: 0.45 },
}));
