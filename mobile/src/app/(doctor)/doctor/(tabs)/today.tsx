import { router } from 'expo-router';
import { View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  SectionHeader,
  Skeleton,
  SkeletonList,
  StatusBadge,
} from '@/components';
import { DoctorAppointmentRow } from '@/features/doctor/components';
import { useDoctorAppointments, useDoctorQueue } from '@/features/doctor/hooks';
import { todayStats } from '@/features/doctor/logic';
import { TodaySummary } from '@/features/doctor/TodaySummary';
import { TabScreen } from '@/features/shared/TabScreen';
import { t } from '@/i18n';
import { formatTime12, todayColombo } from '@/lib/datetime';
import { lastName, stripDoctorTitle } from '@/lib/format';
import { useSession } from '@/session/session';
import { createThemedStyles } from '@/theme';
import type { DoctorAppointment } from '@/types';

function Timeline({ items }: { items: DoctorAppointment[] }) {
  const styles = useStyles();
  return (
    <View testID="doctor-timeline">
      {items.map((a, i) => (
        <View key={a.id} style={styles.tlRow}>
          <View style={styles.tlRail}>
            <View style={[styles.tlDot, a.status === 'COMPLETED' ? styles.tlDotDone : null]} />
            {i < items.length - 1 ? <View style={styles.tlLine} /> : null}
          </View>
          <View style={styles.tlBody}>
            <AppText variant="small" color="textMuted" tabular importantForAccessibility="no" accessibilityElementsHidden>
              {formatTime12(a.time)}
            </AppText>
            <DoctorAppointmentRow appointment={a} onPress={() => router.push(`/doctor/appointments/${a.id}`)} />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function DoctorToday() {
  const styles = useStyles();
  const { user } = useSession();
  const today = todayColombo();
  const appts = useDoctorAppointments(today, today, '', 30_000);
  const queue = useDoctorQueue(30_000);
  const stats = todayStats(appts.data, queue.data);
  const next = queue.data?.current ?? queue.data?.entries.find((e) => e.status === 'WAITING') ?? null;

  const onRefresh = () => {
    appts.refetch().catch(() => undefined);
    queue.refetch().catch(() => undefined);
  };

  return (
    <TabScreen title={t('tab.today')} refreshing={(appts.isRefetching || queue.isRefetching) && !appts.isLoading} onRefresh={onRefresh}>
      {appts.isLoading || queue.isLoading ? (
        <Card>
          <Skeleton height={24} width="60%" />
          <View style={styles.stats}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={styles.stat}>
                <Skeleton height={48} rounded={12} />
              </View>
            ))}
          </View>
        </Card>
      ) : (
        <TodaySummary name={lastName(stripDoctorTitle(user?.fullName ?? ''))} date={today} stats={stats} />
      )}

      <SectionHeader title={t('doctor.nextPatient')} />
      {queue.isError && !queue.data ? (
        <ErrorState error={queue.error} onRetry={() => queue.refetch()} retrying={queue.isRefetching} />
      ) : (
        <Card testID="doctor-next-patient">
          {next ? (
            <View style={styles.next}>
              <View style={styles.badgeNumber}>
                <AppText variant="h2" color="primary" tabular>
                  {next.queueNumber}
                </AppText>
              </View>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{next.patientDisplayName}</AppText>
                <StatusBadge kind="queue" status={next.status} />
              </View>
            </View>
          ) : (
            <AppText variant="body" color="textMuted">
              {t('doctor.noNextPatient')}
            </AppText>
          )}
          <Button label={t('doctor.queue.title')} variant="secondary" icon="people-outline" onPress={() => router.push('/doctor/queue')} />
        </Card>
      )}

      <SectionHeader title={t('doctor.todayList')} actionLabel={t('doctor.appts.title')} onAction={() => router.push('/doctor/appointments')} />
      {appts.isLoading ? (
        <SkeletonList count={3} />
      ) : appts.isError && !appts.data ? (
        <ErrorState error={appts.error} onRetry={() => appts.refetch()} retrying={appts.isRefetching} />
      ) : !appts.data?.length ? (
        <EmptyState title={t('doctor.noToday')} body={t('doctor.noTodayBody')} />
      ) : (
        <Timeline items={appts.data} />
      )}
    </TabScreen>
  );
}

const useStyles = createThemedStyles(({ colors, spacing, radius, touch }) => ({
  flex: { flex: 1, gap: spacing.xs },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  stat: {
    flexGrow: 1,
    flexBasis: '40%',
    minWidth: touch.minSize * 2,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  next: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  badgeNumber: {
    minWidth: touch.minSize + spacing.lg,
    minHeight: touch.minSize + spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  tlRow: { flexDirection: 'row', gap: spacing.md },
  tlRail: { width: spacing.lg, alignItems: 'center' },
  tlDot: {
    width: spacing.md,
    height: spacing.md,
    borderRadius: radius.pill,
    marginTop: spacing.xs,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.primarySoft,
  },
  tlDotDone: { backgroundColor: colors.success },
  tlLine: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: spacing.xs },
  tlBody: { flex: 1, gap: spacing.xs, paddingBottom: spacing.md },
}));
