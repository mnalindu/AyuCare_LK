import Ionicons from '@expo/vector-icons/Ionicons';

import { t } from '@/i18n';
import { initials } from '@/lib/format';
import { createThemedStyles, useTheme } from '@/theme';

import { AnimatedPressable } from './AnimatedPressable';
import { AppText } from './AppText';

export type AvatarButtonProps = {
  /** Signed-in user's name; null or undefined when signed out. */
  name?: string | null;
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
};

/** Person icon when signed out, initials when signed in. 48 dp target. */
export function AvatarButton({ name, onPress, accessibilityLabel, testID = 'avatar-button' }: AvatarButtonProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const label = accessibilityLabel ?? (name ? t('a11y.accountOf', { name }) : t('a11y.signIn'));
  return (
    <AnimatedPressable testID={testID} onPress={onPress} accessibilityLabel={label} style={styles.button}>
      {name ? (
        <AppText variant="label" color="primary" maxFontSizeMultiplier={1.2}>
          {initials(name)}
        </AppText>
      ) : (
        <Ionicons name="person-outline" size={iconSize.md} color={colors.textStrong} />
      )}
    </AnimatedPressable>
  );
}

const useStyles = createThemedStyles(({ colors, touch }) => ({
  button: {
    width: touch.minSize,
    height: touch.minSize,
    borderRadius: touch.minSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
}));
