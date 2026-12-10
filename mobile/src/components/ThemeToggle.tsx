import { t } from '@/i18n';
import { nextThemeMode, useTheme, type ThemeMode } from '@/theme';

import type { IconName } from './Button';
import { IconButton, type IconButtonVariant } from './IconButton';

const ICON: Record<ThemeMode, IconName> = {
  system: 'contrast-outline',
  light: 'sunny-outline',
  dark: 'moon-outline',
};

export function themeModeLabel(mode: ThemeMode): string {
  return t(`theme.mode.${mode}`);
}

/** Cycles System -> Light -> Dark. The label states the current mode. */
export function ThemeToggle({ variant = 'plain', testID = 'theme-toggle' }: { variant?: IconButtonVariant; testID?: string }) {
  const { mode, setMode } = useTheme();
  const next = nextThemeMode(mode);
  return (
    <IconButton
      testID={testID}
      icon={ICON[mode]}
      variant={variant}
      haptic
      accessibilityLabel={t('theme.toggleLabel', { mode: themeModeLabel(mode) })}
      accessibilityHint={t('theme.toggleHint', { next: themeModeLabel(next) })}
      onPress={() => setMode(next)}
    />
  );
}
