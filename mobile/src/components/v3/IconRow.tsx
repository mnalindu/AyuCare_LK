import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { ListRow, type IconName } from '@/components';
import { createThemedStyles, useTheme } from '@/theme';

export type IconRowProps = { icon: IconName; title: string; subtitle?: string; meta?: string; onPress: () => void; testID?: string };

/** `ListRow` with a round icon: one section of a page, with its latest item under the title. */
export function IconRow({ icon, ...row }: IconRowProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <ListRow
      {...row}
      left={
        <View style={styles.icon}>
          <Ionicons name={icon} size={iconSize.md} color={colors.primary} />
        </View>
      }
    />
  );
}

const useStyles = createThemedStyles(({ colors, spacing, radius, touch }) => ({
  icon: {
    width: touch.minSize - spacing.sm,
    height: touch.minSize - spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
