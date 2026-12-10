import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { createThemedStyles } from '@/theme';

export type CardProps = {
  children: ReactNode;
  onPress?: () => void;
  /** Required when the card is pressable. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  tone?: 'default' | 'primary' | 'muted';
  testID?: string;
};

export function Card({ children, onPress, accessibilityLabel, accessibilityHint, style, tone = 'default', testID }: CardProps) {
  const styles = useStyles();
  const toneStyle = tone === 'primary' ? styles.primary : tone === 'muted' ? styles.muted : null;
  if (onPress) {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [styles.card, toneStyle, pressed ? styles.pressed : null, style]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View testID={testID} style={[styles.card, toneStyle, style]}>
      {children}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, elevation }) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    ...elevation.level1,
  },
  primary: { backgroundColor: colors.primary, borderColor: colors.primary },
  muted: { backgroundColor: colors.surfaceAlt, borderColor: colors.border, shadowOpacity: 0, elevation: 0 },
  pressed: { opacity: 0.85 },
}));
