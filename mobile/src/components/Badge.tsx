import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { radius, spacing, useTheme, type ThemeColors } from '@/theme';
import type { AppointmentStatus, QueuePriority, QueueStatus } from '@/types';

import { AppText } from './AppText';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'teal' | 'info';

export function badgeToneColors(colors: ThemeColors, tone: BadgeTone): { bg: string; fg: string } {
  switch (tone) {
    case 'success':
      return { bg: colors.successBg, fg: colors.success };
    case 'warning':
      return { bg: colors.warningBg, fg: colors.warning };
    case 'danger':
      return { bg: colors.dangerBg, fg: colors.danger };
    case 'teal':
      return { bg: colors.primarySoft, fg: colors.primary };
    case 'info':
      return { bg: colors.infoBg, fg: colors.info };
    default:
      return { bg: colors.neutralBg, fg: colors.neutral };
  }
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const { colors } = useTheme();
  const c = badgeToneColors(colors, tone);
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]} accessible accessibilityLabel={label}>
      <View style={[styles.dot, { backgroundColor: c.fg }]} />
      <AppText variant="small" style={{ color: c.fg }} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

export const APPOINTMENT_TONE: Record<AppointmentStatus, BadgeTone> = {
  REQUESTED: 'warning',
  CONFIRMED: 'teal',
  CHECKED_IN: 'info',
  IN_CONSULTATION: 'info',
  COMPLETED: 'success',
  CANCELLED: 'neutral',
  NO_SHOW: 'danger',
};

export const QUEUE_TONE: Record<QueueStatus, BadgeTone> = {
  NOT_CHECKED_IN: 'neutral',
  WAITING: 'warning',
  CALLED: 'teal',
  IN_CONSULTATION: 'info',
  COMPLETED: 'success',
  SKIPPED: 'danger',
};

export const PRIORITY_TONE: Record<QueuePriority, BadgeTone> = {
  URGENT: 'danger',
  PREGNANT: 'info',
  SENIOR: 'warning',
  NORMAL: 'neutral',
};

export type StatusBadgeProps =
  | { kind: 'appointment'; status: AppointmentStatus }
  | { kind: 'queue'; status: QueueStatus }
  | { kind: 'priority'; status: QueuePriority };

/** Maps an appointment/queue status or priority to its shared tone and label. */
export function StatusBadge(props: StatusBadgeProps) {
  if (props.kind === 'appointment') return <Badge tone={APPOINTMENT_TONE[props.status]} label={t(`status.${props.status}`)} />;
  if (props.kind === 'queue') return <Badge tone={QUEUE_TONE[props.status]} label={t(`queue.status.${props.status}`)} />;
  return <Badge tone={PRIORITY_TONE[props.status]} label={t(`priority.${props.status}`)} />;
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs + 1,
    borderRadius: radius.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
