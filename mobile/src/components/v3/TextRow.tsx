import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppText, type IconName } from '@/components';
import { createThemedStyles, useTheme } from '@/theme';

export type TextRowProps = { icon?: IconName; title: string; body?: string; testID?: string };

/** Row of a list card that is only read. Unlike `ListRow` it never cuts its text. */
export function TextRow({ icon, title, body, testID }: TextRowProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <View style={styles.row} accessible testID={testID}>
      {icon ? <Ionicons name={icon} size={iconSize.md} color={colors.primary} /> : null}
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        {body ? (
          <AppText variant="body" color="textMuted">
            {body}
          </AppText>
        ) : null}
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
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  text: { flex: 1, gap: spacing.xxs },
}));
