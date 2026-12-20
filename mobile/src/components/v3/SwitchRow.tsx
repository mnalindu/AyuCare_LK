import { Switch, View } from 'react-native';

import { AppText } from '@/components';
import { createThemedStyles, useTheme } from '@/theme';

export type SwitchRowProps = {
  title: string;
  hint?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  testID?: string;
};

/** Setting with a title, a short explanation and an on/off switch. */
export function SwitchRow({ title, hint, value, onValueChange, disabled = false, testID }: SwitchRowProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        {hint ? (
          <AppText variant="caption" color="textMuted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <View style={styles.control}>
        <Switch
          testID={testID}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          accessibilityRole="switch"
          accessibilityLabel={title}
          accessibilityState={{ checked: value, disabled }}
          hitSlop={styles.slop}
          trackColor={{ false: colors.borderStrong, true: colors.primary }}
          thumbColor={colors.surface}
          ios_backgroundColor={colors.borderStrong}
        />
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ spacing, touch }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.minSize,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  text: { flex: 1, gap: spacing.xxs },
  control: { minWidth: touch.minSize, minHeight: touch.minSize, alignItems: 'center', justifyContent: 'center' },
  slop: { top: spacing.sm, bottom: spacing.sm, left: spacing.xs, right: spacing.xs },
}));
