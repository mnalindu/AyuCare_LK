import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppText, Button, Card, EmptyState, ErrorState, ProgressBar, Skeleton, StatusBadge } from '@/components';
import { TabScreen } from '@/features/shared/TabScreen';
import { doctorTitle } from '@/features/patient/components';
import { useMyQueue } from '@/features/patient/hooks';
import { aheadLabel, useCalledHaptic, waitLabel } from '@/features/patient/queue';
import { t } from '@/i18n';
import { formatTimestampTime } from '@/lib/datetime';
import { lastName } from '@/lib/format';
import { createThemedStyles, radius, spacing, useTheme } from '@/theme';
import type { PatientQueue } from '@/types';

function StatusMessage({ q }: { q: PatientQueue }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const doctor = doctorTitle(q.doctorName);
  switch (q.status) {
    case 'CALLED':
      return (
        <View style={styles.called} accessibilityRole="alert" accessibilityLiveRegion="assertive" testID="called-banner">
          <Ionicons name="megaphone-outline" size={28} color={colors.textOnPrimary} />
          <AppText variant="heading" color="textOnPrimary" style={styles.flex}>
            {t('queue.called', { doctor: lastName(q.doctorName) })}
          </AppText>
        </View>
      );
    case 'NOT_CHECKED_IN':
      return (
        <Card tone="muted">
          <AppText variant="bodyStrong">{t('queue.checkIn')}</AppText>
          <AppText variant="caption" color="textMuted">
            {doctor}
          </AppText>
        </Card>
      );
    case 'IN_CONSULTATION':
      return (
        <Card tone="muted">
          <AppText variant="bodyStrong">{t('queue.inConsultation')}</AppText>
        </Card>
      );
    case 'COMPLETED':
      return (
        <Card tone="muted">
          <AppText variant="bodyStrong">{t('queue.completed')}</AppText>
        </Card>
      );
    case 'SKIPPED':
      return (
        <Card tone="muted">
          <AppText variant="bodyStrong" color="danger">
            {t('queue.skipped')}
          </AppText>
        </Card>
      );
    default:
      return null;
  }
}

export default function QueueScreen() {
  const styles = useStyles();
  const query = useMyQueue(10_000);
  const q = query.data;
  useCalledHaptic(q);

  const refresh = () => query.refetch();

  return (
    <TabScreen title={t('queue.title')} refreshing={query.isRefetching && !query.isLoading} onRefresh={refresh}>
      {query.isLoading ? (
        <Card>
          <Skeleton width="40%" height={14} />
          <Skeleton width={160} height={48} />
          <Skeleton width="60%" height={16} />
          <Skeleton height={8} />
        </Card>
      ) : query.isError && q === undefined ? (
        <ErrorState error={query.error} onRetry={refresh} retrying={query.isRefetching} />
      ) : !q ? (
        <EmptyState title={t('queue.noBooking')} body={t('queue.noBookingBody')} icon="people-outline" />
      ) : (
        <>
          <StatusMessage q={q} />
          <Card>
            <View style={styles.topRow}>
              <AppText variant="label" color="textMuted">
                {t('queue.yourNumber')}
              </AppText>
              <StatusBadge kind="queue" status={q.status} />
            </View>
            <AppText
              variant="display"
              tabular
              accessibilityLabel={`${t('queue.yourNumber')} ${q.queueNumber}`}
              testID="queue-number"
            >
              {q.queueNumber}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {`${t('queue.doctor')}: ${doctorTitle(q.doctorName)}`}
            </AppText>

            {q.status === 'WAITING' ? (
              <View style={styles.waiting}>
                <AppText variant="heading" testID="queue-ahead">
                  {aheadLabel(q.patientsAhead)}
                </AppText>
                {waitLabel(q.estimatedWaitMinutes) ? (
                  <View>
                    <AppText variant="caption" color="textMuted">
                      {t('queue.waitLabel')}
                    </AppText>
                    <AppText variant="bodyStrong" testID="queue-wait">
                      {waitLabel(q.estimatedWaitMinutes)}
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      {t('queue.waitNote')}
                    </AppText>
                  </View>
                ) : null}
              </View>
            ) : null}

            {typeof q.progress === 'number' ? <ProgressBar value={q.progress} label={t('queue.progress')} /> : null}
          </Card>

          <View style={styles.footerRow}>
            <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
              {query.dataUpdatedAt ? t('common.updatedAt', { time: formatTimestampTime(new Date(query.dataUpdatedAt).toISOString()) }) : ''}
            </AppText>
            <Button
              label={t('common.refresh')}
              icon="refresh"
              variant="ghost"
              block={false}
              onPress={refresh}
              loading={query.isRefetching}
            />
          </View>
        </>
      )}
    </TabScreen>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  flex: { flex: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  waiting: { gap: spacing.sm, marginTop: spacing.sm },
  called: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, flexWrap: 'wrap' },
}));
