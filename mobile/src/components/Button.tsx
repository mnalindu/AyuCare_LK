import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, touch, useTheme, type ThemeColors } from '@/theme';

import { AppText, type AppTextColor } from './AppText';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'outline';
export type IconName = ComponentProps<typeof Ionicons>['name'];

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  /** Stretch to the container width (default true). */
  block?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

type VariantColors = { bg: string; pressed: string; border: string; text: AppTextColor; icon: string };

function variantColors(c: ThemeColors, variant: ButtonVariant): VariantColors {
  switch (variant) {
    case 'secondary':
      return { bg: c.primarySoft, pressed: c.primarySoftPressed, border: c.primarySoft, text: 'primary', icon: c.primary };
    case 'ghost':
      return { bg: c.transparent, pressed: c.neutralBg, border: c.transparent, text: 'primary', icon: c.primary };
    case 'destructive':
      return { bg: c.danger, pressed: c.dangerPressed, border: c.danger, text: 'onDanger', icon: c.onDanger };
    case 'outline':
      return { bg: c.surface, pressed: c.neutralBg, border: c.borderStrong, text: 'textStrong', icon: c.textStrong };
    default:
      return { bg: c.primary, pressed: c.primaryPressed, border: c.primary, text: 'onPrimary', icon: c.onPrimary };
  }
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  block = true,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: ButtonProps) {
  const { colors } = useTheme();
  const v = variantColors(colors, variant);
  const inactive = disabled || loading;
  return (
    <Pressable
      testID={testID}
      onPress={inactive ? undefined : onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: pressed && !inactive ? v.pressed : v.bg, borderColor: v.border },
        block ? styles.block : styles.inline,
        inactive && !loading ? styles.disabled : null,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={v.icon} />
        ) : icon ? (
          <Ionicons name={icon} size={20} color={v.icon} />
        ) : null}
        <AppText variant="bodyStrong" color={v.text} numberOfLines={2} align="center">
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch.minSize,
    borderRadius: radius.button,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    justifyContent: 'center',
  },
  block: { alignSelf: 'stretch' },
  inline: { alignSelf: 'flex-start' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  disabled: { opacity: 0.45 },
});
