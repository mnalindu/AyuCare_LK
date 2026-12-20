import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedPressable, AppText, type IconName } from '@/components';
import { createThemedStyles, useTheme } from '@/theme';

export type ActionTileProps = { icon: IconName; label: string; onPress: () => void; testID?: string };

/** Half-width tile with a round icon, the same look as the quick actions on Home. Put tiles in an `ActionGrid`. */
export function ActionTile({ icon, label, onPress, testID }: ActionTileProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <AnimatedPressable onPress={onPress} accessibilityLabel={label} style={styles.tile} testID={testID}>
      <View style={styles.icon}>
        <Ionicons name={icon} size={iconSize.lg} color={colors.primary} />
      </View>
      <AppText variant="label" align="center" numberOfLines={2}>
        {label}
      </AppText>
    </AnimatedPressable>
  );
}

export function ActionGrid({ children }: { children: ReactNode }) {
  return <View style={useStyles().grid}>{children}</View>;
}

const useStyles = createThemedStyles(({ colors, spacing, radius, touch, elevation }) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: touch.minSize * 2,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    ...elevation.level1,
  },
  icon: {
    width: touch.minSize - spacing.sm,
    height: touch.minSize - spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
