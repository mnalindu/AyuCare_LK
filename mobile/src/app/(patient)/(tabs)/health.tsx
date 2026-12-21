import type { UseQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';

import { Card, Divider, ErrorState, SectionHeader, SkeletonCard } from '@/components';
import { IconRow } from '@/components/v3/IconRow';
import { isWaitingOffline, NothingSaved } from '@/components/v3/NothingSaved';
import { AllergyCard } from '@/features/health/AllergyCard';
import { useHealthSummary, useLatestLabReport, useLatestPrescription, useLatestReading, useLatestVisit } from '@/features/health/hooks';
import { useBranchInfo, useFeature } from '@/features/hospital/hooks';
import { doctorTitle } from '@/features/patient/components';
import { TabScreen } from '@/features/shared/TabScreen';
import { t, type StringKey } from '@/i18n';
import { formatDate, todayColombo } from '@/lib/datetime';
import { createThemedStyles } from '@/theme';
import type { HealthReading } from '@/types';

const dayOf = (timestamp: string) => formatDate(todayColombo(new Date(timestamp)));

function readingText(r: HealthReading): string {
  return `${t(`health.reading.${r.type}`)} ${r.value2 === null ? r.value : `${r.value}/${r.value2}`} ${r.unit}`;
}

/** The latest item of a section, or why there is none to show. */
function latest<T>(query: UseQueryResult<T | null>, show: (item: T) => string, none: StringKey): string {
  if (query.data) return show(query.data);
  if (query.data === null) return t(none);
  if (isWaitingOffline(query)) return t('health.rowOffline');
  return query.isError ? t('health.rowError') : t('common.loading');
}

export default function HealthScreen() {
  const styles = useStyles();
  const info = useBranchInfo();
  const summary = useHealthSummary();
  const visit = useLatestVisit();
  const prescription = useLatestPrescription();
  const lab = useLatestLabReport();
  const reading = useLatestReading();

  const labsOn = useFeature('labs');
  const queries = [info, summary, visit, prescription, ...(labsOn ? [lab] : []), reading];
  const failed = queries.filter((q) => q.isError && q.data === undefined);
  const refetch = (list: typeof queries) => list.forEach((q) => q.refetch().catch(() => undefined));

  return (
    <TabScreen
      title={t('tab.health')}
      refreshing={failed.length === 0 && queries.some((q) => q.isRefetching)}
      onRefresh={() => refetch(queries)}
      testID="health-screen"
    >
      {failed[0] ? (
        <Card>
          <ErrorState error={failed[0].error} onRetry={() => refetch(failed)} retrying={failed.some((q) => q.isFetching)} />
        </Card>
      ) : null}
      {queries.some(isWaitingOffline) ? (
        <Card>
          <NothingSaved />
        </Card>
      ) : null}
      {summary.data ? (
        <AllergyCard allergies={summary.data.allergies} />
      ) : summary.isError || isWaitingOffline(summary) ? null : (
        <SkeletonCard lines={1} withBadge={false} />
      )}

      <SectionHeader title={t('health.sections')} />
      <Card style={styles.list}>
        <IconRow
          icon="document-text-outline"
          title={t('health.visits')}
          subtitle={latest(visit, (v) => doctorTitle(v.doctor.fullName), 'health.visitsNone')}
          meta={visit.data ? formatDate(visit.data.date) : undefined}
          onPress={() => router.push('/visits')}
          testID="health-row-visits"
        />
        <Divider />
        <IconRow
          icon="medical-outline"
          title={t('health.prescriptions')}
          subtitle={latest(prescription, (p) => p.items.map((i) => i.medicineName).join(', '), 'health.prescriptionsNone')}
          meta={prescription.data ? dayOf(prescription.data.issuedAt) : undefined}
          onPress={() => router.push('/prescriptions')}
          testID="health-row-prescriptions"
        />
        <Divider />
        {labsOn ? (
          <>
            <IconRow
              icon="flask-outline"
              title={t('health.labs')}
              subtitle={latest(lab, (l) => l.title, 'health.labsNone')}
              meta={lab.data ? t(lab.data.status === 'RELEASED' ? 'health.labReady' : 'health.labInProgress') : undefined}
              onPress={() => router.push('/labs')}
              testID="health-row-labs"
            />
            <Divider />
          </>
        ) : null}
        <IconRow
          icon="alarm-outline"
          title={t('health.reminders')}
          subtitle={t('health.remindersNone')}
          onPress={() => router.push('/reminders')}
          testID="health-row-reminders"
        />
        <Divider />
        <IconRow
          icon="pulse-outline"
          title={t('health.tracker')}
          subtitle={latest(reading, readingText, 'health.trackerNone')}
          meta={reading.data ? `${dayOf(reading.data.takenAt)}, ${t('health.addedByYou')}` : undefined}
          onPress={() => router.push('/tracker')}
          testID="health-row-tracker"
        />
      </Card>
    </TabScreen>
  );
}

const useStyles = createThemedStyles(() => ({ list: { padding: 0, gap: 0, overflow: 'hidden' } }));
