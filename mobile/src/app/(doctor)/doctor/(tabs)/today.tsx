import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Screen,
  SectionHeader,
  Skeleton,
  SkeletonList,
  StatCard,
  StatusBadge,
} from '@/components';
import { BranchChip } from '@/features/directory/components';
import { DoctorAppointmentRow } from '@/features/doctor/components';
import { useDoctorAppointments, useDoctorQueue } from '@/features/doctor/hooks';
import { todayStats } from '@/features/doctor/logic';
import { AccountMenuButton } from '@/features/shared/AccountMenu';
import { t } from '@/i18n';
import { formatDate, todayColombo } from '@/lib/datetime';
import { lastName, stripDoctorTitle } from '@/lib/format';
import { useSession } from '@/session/session';
import { spacing } from '@/theme';

export default function DoctorToday() {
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
    <Screen
      title={t('doctor.greeting', { name: lastName(stripDoctorTitle(user?.fullName ?? '')) })}
      subtitle={formatDate(today, 'long')}
      headerRight={<AccountMenuButton />}
      refreshing={(appts.isRefetching || queue.isRefetching) && !appts.isLoading}
      onRefresh={onRefresh}
    >
      <BranchChip onPress={() => router.push('/branch-picker')} />
      {appts.isLoading || queue.isLoading ? (
        <View style={styles.stats}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.statSkeleton}>
              <Skeleton height={64} rounded={12} />
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.stats}>
          <StatCard label={t('doctor.stat.appointments')} value={String(stats.appointments)} />
          <StatCard label={t('doctor.stat.waiting')} value={String(stats.waiting)} />
          <StatCard label={t('doctor.stat.completed')} value={String(stats.completed)} />
          {stats.avgConsult !== null ? (
            <StatCard label={t('doctor.stat.avgConsult')} value={t('common.minutesShort', { count: stats.avgConsult })} />
          ) : null}
        </View>
      )}

      <SectionHeader title={t('doctor.nextPatient')} />
      {queue.isError && !queue.data ? (
        <ErrorState error={queue.error} onRetry={() => queue.refetch()} retrying={queue.isRefetching} />
      ) : (
        <Card>
          {next ? (
            <View style={styles.next}>
              <AppText variant="title" tabular>
                {next.queueNumber}
              </AppText>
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

      <SectionHeader
        title={t('doctor.todayList')}
        actionLabel={t('doctor.appts.title')}
        onAction={() => router.push('/doctor/appointments')}
      />
      {appts.isLoading ? (
        <SkeletonList count={3} />
      ) : appts.isError && !appts.data ? (
        <ErrorState error={appts.error} onRetry={() => appts.refetch()} retrying={appts.isRefetching} />
      ) : !appts.data?.length ? (
        <EmptyState title={t('doctor.noToday')} body={t('doctor.noTodayBody')} />
      ) : (
        <View style={styles.list}>
          {appts.data.map((a) => (
            <DoctorAppointmentRow key={a.id} appointment={a} onPress={() => router.push(`/doctor/appointments/${a.id}`)} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: spacing.xs },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statSkeleton: { flexGrow: 1, flexBasis: '45%', minWidth: 140 },
  next: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  list: { gap: spacing.md },
});
