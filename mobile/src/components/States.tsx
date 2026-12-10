import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { errorMessage, isMockMode } from '@/api';
import { t } from '@/i18n';
import { useIsOnline } from '@/lib/hooks';
import { createThemedStyles, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button, type IconName } from './Button';

export type EmptyStateProps = {
  title: string;
  body?: string;
  icon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ title, body, icon = 'calendar-clear-outline', actionLabel, onAction }: EmptyStateProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.state}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={28} color={colors.primary} />
      </View>
      <AppText variant="heading" align="center" accessibilityRole="header">
        {title}
      </AppText>
      {body ? (
        <AppText variant="body" color="textMuted" align="center">
          {body}
        </AppText>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} block={false} style={styles.action} /> : null}
    </View>
  );
}

export type ErrorStateProps = { error: unknown; onRetry: () => void; retrying?: boolean; title?: string };

export function ErrorState({ error, onRetry, retrying = false, title }: ErrorStateProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.state} accessibilityLiveRegion="polite">
      <View style={[styles.iconWrap, styles.iconDanger]}>
        <Ionicons name="alert-circle-outline" size={28} color={colors.danger} />
      </View>
      <AppText variant="heading" align="center" accessibilityRole="header">
        {title ?? t('error.loadTitle')}
      </AppText>
      <AppText variant="body" color="textMuted" align="center">
        {errorMessage(error)}
      </AppText>
      <Button
        label={t('common.retry')}
        onPress={onRetry}
        loading={retrying}
        icon="refresh"
        variant="outline"
        block={false}
        style={styles.action}
      />
    </View>
  );
}

/** Small "Sample data mode" line for Profile -> About; renders nothing outside mock mode. */
export function SampleDataNote() {
  const styles = useStyles();
  const { colors } = useTheme();
  if (!isMockMode) return null;
  return (
    <View style={styles.sampleNote} testID="sample-data-note">
      <Ionicons name="flask-outline" size={16} color={colors.textMuted} />
      <AppText variant="caption" color="textMuted" style={styles.bannerText}>
        {t('demo.sampleDataMode')}
      </AppText>
    </View>
  );
}

export function OfflineBanner() {
  const styles = useStyles();
  const { colors } = useTheme();
  const online = useIsOnline();
  if (online) return null;
  return (
    <View style={[styles.banner, styles.offline]} accessibilityRole="alert" accessibilityLiveRegion="polite" testID="offline-banner">
      <Ionicons name="cloud-offline-outline" size={16} color={colors.onInverse} />
      <AppText variant="small" color="onInverse" style={styles.bannerText}>
        {t('offline.banner')}
      </AppText>
    </View>
  );
}

/** Inline note used when writes are disabled offline. */
export function OfflineWriteNote() {
  const online = useIsOnline();
  if (online) return null;
  return (
    <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
      {t('offline.writeDisabled')}
    </AppText>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing }) => ({
  state: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg, gap: spacing.sm },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  iconDanger: { backgroundColor: colors.dangerBg },
  action: { marginTop: spacing.sm },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.input,
  },
  bannerText: { flex: 1 },
  sampleNote: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  offline: { backgroundColor: colors.inverseSurface },
}));
