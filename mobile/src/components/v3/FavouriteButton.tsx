import Ionicons from '@expo/vector-icons/Ionicons';

import { AnimatedPressable } from '@/components';
import { createThemedStyles, useTheme } from '@/theme';

export type FavouriteButtonProps = { label: string; on: boolean; onPress: () => void; disabled?: boolean; testID?: string };

/** Star that is on or off. A switch, so that both phones read out whether it is on. */
export function FavouriteButton({ label, on, onPress, disabled = false, testID }: FavouriteButtonProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled }}
      style={styles.button}
      testID={testID}
    >
      <Ionicons name={on ? 'star' : 'star-outline'} size={iconSize.lg} color={on ? colors.accent : colors.textMuted} />
    </AnimatedPressable>
  );
}

const useStyles = createThemedStyles(({ touch }) => ({
  button: { width: touch.minSize, height: touch.minSize, alignItems: 'center', justifyContent: 'center' },
}));
