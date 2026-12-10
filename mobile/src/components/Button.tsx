import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';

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

const VARIANTS: Record<ButtonVariant, { bg: string; pressed: string; border: string; text: AppTextColor; icon: string }> = {
  primary: { bg: colors.primary, pressed: colors.primaryDark, border: colors.primary, text: 'textOnPrimary', icon: colors.textOnPrimary },
  secondary: { bg: colors.primarySoft, pressed: '#D3EAEC', border: colors.primarySoft, text: 'primary', icon: colors.primary },
  ghost: { bg: colors.transparent, pressed: colors.neutralBg, border: colors.transparent, text: 'primary', icon: colors.primary },
  destructive: { bg: colors.danger, pressed: '#8F1C13', border: colors.danger, text: 'textOnPrimary', icon: colors.textOnPrimary },
  outline: { bg: colors.surface, pressed: colors.neutralBg, border: colors.borderStrong, text: 'textStrong', icon: colors.textStrong },
};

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
  const v = VARIANTS[variant];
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
