import type { UseQueryResult } from '@tanstack/react-query';
import { View } from 'react-native';

import { AppText, Card, ErrorState, SectionHeader, SkeletonCard } from '@/components';
import { isWaitingOffline, NothingSaved } from '@/components/v3/NothingSaved';
import { t } from '@/i18n';
import { formatTime12, formatTimestampTime } from '@/lib/datetime';
import { createThemedStyles } from '@/theme';
import type { DoctorToday } from '@/types';

/** One sentence, so that a screen reader says it at once. A session that does not run never shows a wait. */
export function todayText(d: DoctorToday, today: string): string {
  // Saved numbers of an earlier day are never shown as today's.
  if (d.date !== today) return t('doctor.today.notYet');
  switch (d.session) {
    case 'NOT_WORKING':
      return t('doctor.today.notWorking');
    case 'ENDED':
      return t('doctor.today.ended');
    case 'NOT_STARTED':
      return d.startsAt
        ? `${t('doctor.today.notStarted')} ${t('doctor.today.startsAt', { time: formatTime12(d.startsAt) })}`
        : t('doctor.today.notStarted');
    default:
      return [
        d.nowServing ? t('doctor.today.serving', { number: d.nowServing }) : null,
        t(d.waitingCount === 1 ? 'doctor.today.waitingOne' : 'doctor.today.waitingOther', { count: d.waitingCount }),
        d.estimatedWaitMinutes !== null ? t('doctor.today.about', { minutes: d.estimatedWaitMinutes }) : null,
      ]
        .filter(Boolean)
        .join(' ');
  }
}

export function DoctorTodayCard({ today, date }: { today: UseQueryResult<DoctorToday>; date: string }) {
  const styles = useStyles();
  const d = today.data;
  const current = d?.date === date;
  return (
    <View style={styles.section} testID="doctor-today">
      <SectionHeader title={t('doctor.today.title')} />
      {d ? (
        <Card>
          <View accessibilityLiveRegion="polite" testID="doctor-today-status">
            <AppText variant="bodyStrong">{todayText(d, date)}</AppText>
          </View>
          {current && d.session === 'RUNNING' && d.estimatedWaitMinutes !== null ? (
            <AppText variant="caption" color="textMuted">
              {t('queue.waitNote')}
            </AppText>
          ) : null}
          {current ? (
            <AppText variant="caption" color="textMuted">
              {t('doctor.today.updated', { time: formatTimestampTime(d.updatedAt) })}
            </AppText>
          ) : null}
        </Card>
      ) : today.isError ? (
        <Card>
          <ErrorState error={today.error} onRetry={() => today.refetch()} retrying={today.isRefetching} />
        </Card>
      ) : isWaitingOffline(today) ? (
        <Card>
          <NothingSaved />
        </Card>
      ) : (
        <SkeletonCard lines={2} withBadge={false} />
      )}
    </View>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({ section: { gap: spacing.sm } }));
