import { useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  ConfirmSheet,
  Divider,
  EmptyState,
  ErrorState,
  OfflineWriteNote,
  SectionHeader,
  SkeletonList,
  StatusBadge,
  useToast,
} from '@/components';
import { TabScreen } from '@/features/shared/TabScreen';
import { QueueRow } from '@/features/doctor/components';
import { useCallNext, useDoctorQueue, useQueueAction } from '@/features/doctor/hooks';
import { callNextBlockedMessage, queueErrorMessage } from '@/features/doctor/logic';
import { t } from '@/i18n';
import { formatTimestampTime } from '@/lib/datetime';
import { useIsOnline } from '@/lib/hooks';
import { createThemedStyles, radius, spacing } from '@/theme';
import type { QueueAction } from '@/types';

function Count({ label, value }: { label: string; value: number }) {
  const styles = useStyles();
  return (
    <View style={styles.count} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="title" tabular>
        {value}
      </AppText>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
    </View>
  );
}

export default function DoctorQueueScreen() {
  const styles = useStyles();
  const query = useDoctorQueue(10_000);
  const callNext = useCallNext();
  const action = useQueueAction();
  const toast = useToast();
  const online = useIsOnline();
  const [confirmSkip, setConfirmSkip] = useState(false);

  const q = query.data;
  const current = q?.current ?? null;
  const blocked = callNextBlockedMessage(q);
  const busy = callNext.isPending || action.isPending;
  const updatedAt = query.dataUpdatedAt ? new Date(query.dataUpdatedAt) : null;

  const onCallNext = () => {
    if (busy) return;
    callNext.mutate(undefined, {
      onSuccess: () => toast.show(t('doctor.queue.called')),
      onError: (e) => toast.show(queueErrorMessage(e), 'error'),
    });
  };

  const onAction = (a: QueueAction) => {
    if (!current || busy) return;
    action.mutate(
      { entryId: current.id, action: a },
      {
        onSuccess: () => {
          setConfirmSkip(false);
          toast.show(t('doctor.queue.updated'));
        },
        onError: (e) => {
          setConfirmSkip(false);
          toast.show(queueErrorMessage(e), 'error');
        },
      },
    );
  };

  const waiting = q?.entries.filter((e) => e.status === 'WAITING').length ?? 0;
  const done = q?.entries.filter((e) => e.status === 'COMPLETED').length ?? 0;
  const skipped = q?.entries.filter((e) => e.status === 'SKIPPED').length ?? 0;

  return (
    <TabScreen title={t('doctor.queue.title')} refreshing={query.isRefetching && !query.isLoading} onRefresh={() => query.refetch()}>
      {query.isLoading ? (
        <SkeletonList count={4} lines={1} />
      ) : query.isError && !q ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isRefetching} />
      ) : !q || q.entries.length === 0 ? (
        <EmptyState title={t('doctor.queue.empty')} body={t('doctor.queue.emptyBody')} icon="people-outline" />
      ) : (
        <>
          <Card>
            <View style={styles.counts}>
              <Count label={t('doctor.queue.count.waiting')} value={waiting} />
              <Count label={t('doctor.queue.count.done')} value={done} />
              <Count label={t('doctor.queue.count.skipped')} value={skipped} />
            </View>
          </Card>

          {current ? (
            <Card style={styles.current} testID="current-patient">
              <AppText variant="label" color="primary">
                {t('doctor.queue.current')}
              </AppText>
              <View style={styles.currentRow}>
                <AppText variant="display" tabular>
                  {current.queueNumber}
                </AppText>
                <View style={styles.flex}>
                  <AppText variant="heading">{current.patientDisplayName}</AppText>
                  <View style={styles.badges}>
                    <StatusBadge kind="queue" status={current.status} />
                    {current.priority !== 'NORMAL' ? <StatusBadge kind="priority" status={current.priority} /> : null}
                  </View>
                </View>
              </View>
              {current.allowedActions.includes('START') ? (
                <Button
                  label={t('doctor.queue.start')}
                  icon="play"
                  onPress={() => onAction('START')}
                  loading={action.isPending && action.variables?.action === 'START'}
                  disabled={busy || !online}
                  testID="queue-start"
                />
              ) : null}
              {current.allowedActions.includes('COMPLETE') ? (
                <Button
                  label={t('doctor.queue.complete')}
                  icon="checkmark-done"
                  onPress={() => onAction('COMPLETE')}
                  loading={action.isPending && action.variables?.action === 'COMPLETE'}
                  disabled={busy || !online}
                  testID="queue-complete"
                />
              ) : null}
              {current.allowedActions.includes('SKIP') ? (
                <Button
                  label={t('doctor.queue.skip')}
                  variant="outline"
                  icon="play-skip-forward"
                  onPress={() => setConfirmSkip(true)}
                  disabled={busy || !online}
                  testID="queue-skip"
                />
              ) : null}
            </Card>
          ) : null}

          <View style={styles.callNext}>
            <Button
              label={t('doctor.queue.callNext')}
              icon="megaphone-outline"
              onPress={onCallNext}
              loading={callNext.isPending}
              disabled={!q.canCallNext || busy || !online}
              accessibilityHint={blocked ?? undefined}
              testID="call-next"
            />
            {blocked ? (
              <AppText variant="caption" color="textMuted" testID="call-next-reason">
                {blocked}
              </AppText>
            ) : null}
            <OfflineWriteNote />
          </View>

          <Card style={styles.listCard}>
            <SectionHeader title={t('doctor.queue.list')} />
            {q.entries.map((e, i) => (
              <View key={e.id}>
                {i > 0 ? <Divider /> : null}
                <QueueRow entry={e} now={updatedAt ?? new Date(q.updatedAt)} />
              </View>
            ))}
          </Card>

          {updatedAt ? (
            <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
              {t('common.updatedAt', { time: formatTimestampTime(updatedAt.toISOString()) })}
            </AppText>
          ) : null}
        </>
      )}

      <ConfirmSheet
        visible={confirmSkip}
        title={t('doctor.queue.skipTitle')}
        body={t('doctor.queue.skipBody', { name: current?.patientDisplayName ?? '' })}
        confirmLabel={t('doctor.queue.skip')}
        destructive
        loading={action.isPending}
        onConfirm={() => onAction('SKIP')}
        onCancel={() => setConfirmSkip(false)}
      />
    </TabScreen>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  flex: { flex: 1, gap: spacing.xs },
  counts: { flexDirection: 'row', justifyContent: 'space-around' },
  count: { alignItems: 'center', minWidth: 72 },
  current: { borderColor: colors.primary, borderWidth: 2 },
  currentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  callNext: { gap: spacing.xs },
  listCard: { gap: 0, borderRadius: radius.card },
}));
