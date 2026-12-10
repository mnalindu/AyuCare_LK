import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { createThemedStyles, useTheme, type ThemeColors } from '@/theme';

import { AppText } from './AppText';
import type { IconName } from './Button';

export type InfoTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral' | 'primary';

const DEFAULT_ICON: Record<InfoTone, IconName> = {
  info: 'information-circle-outline',
  success: 'checkmark-circle-outline',
  warning: 'warning-outline',
  danger: 'alert-circle-outline',
  neutral: 'information-circle-outline',
  primary: 'sparkles-outline',
};

function toneColors(c: ThemeColors, tone: InfoTone): { bg: string; fg: string } {
  switch (tone) {
    case 'success':
      return { bg: c.successBg, fg: c.success };
    case 'warning':
      return { bg: c.warningBg, fg: c.warning };
    case 'danger':
      return { bg: c.dangerBg, fg: c.danger };
    case 'neutral':
      return { bg: c.neutralBg, fg: c.neutral };
    case 'primary':
      return { bg: c.primarySoft, fg: c.primary };
    default:
      return { bg: c.infoBg, fg: c.info };
  }
}

export type InfoCardProps = {
  title?: string;
  body?: string;
  tone?: InfoTone;
  icon?: IconName;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Tinted note card: notices, tips, error summaries. */
export function InfoCard({ title, body, tone = 'info', icon, children, style, testID }: InfoCardProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const c = toneColors(colors, tone);
  return (
    <View testID={testID} style={[styles.card, { backgroundColor: c.bg }, style]} accessible={!children}>
      <Ionicons name={icon ?? DEFAULT_ICON[tone]} size={iconSize.md} color={c.fg} />
      <View style={styles.text}>
        {title ? (
          <AppText variant="bodyStrong" color="textStrong">
            {title}
          </AppText>
        ) : null}
        {body ? (
          <AppText variant="bodySmall" color="textStrong">
            {body}
          </AppText>
        ) : null}
        {children}
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ radius, spacing }) => ({
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.lg, borderRadius: radius.md },
  text: { flex: 1, gap: spacing.xxs },
}));
