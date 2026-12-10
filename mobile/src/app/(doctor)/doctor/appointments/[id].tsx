import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { errorMessage } from '@/api/errors';
import {
  AppText,
  Avatar,
  Button,
  Card,
  ConfirmSheet,
  ErrorState,
  KeyValueRow,
  OfflineWriteNote,
  Screen,
  SectionHeader,
  SkeletonCard,
  StatusBadge,
  useToast,
} from '@/components';
import { useDoctorAppointment, usePatientSummary, useUpdateAppointmentStatus } from '@/features/doctor/hooks';
import { t } from '@/i18n';
import { formatDate, formatTime12 } from '@/lib/datetime';
import { useIsOnline } from '@/lib/hooks';
import { spacing } from '@/theme';
import type { DoctorAppointmentAction } from '@/types';

export default function DoctorAppointmentDetail() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useDoctorAppointment(id);
  const a = query.data;
  const summary = usePatientSummary(a?.patient.id);
  const update = useUpdateAppointmentStatus();
  const toast = useToast();
  const online = useIsOnline();
  const [pendingAction, setPendingAction] = useState<DoctorAppointmentAction | null>(null);

  const onConfirm = () => {
    if (!a || !pendingAction || update.isPending) return;
    update.mutate(
      { id: a.id, action: pendingAction },
      {
        onSuccess: () => {
          setPendingAction(null);
          toast.show(t('doctor.appt.updated'));
        },
        onError: (e) => {
          setPendingAction(null);
          toast.show(errorMessage(e), 'error');
        },
      },
    );
  };

  const s = summary.data;
  const name = a?.patient.fullName ?? '';

  return (
    <Screen edges={['left', 'right']} refreshing={query.isRefetching && !query.isLoading} onRefresh={() => query.refetch()}>
      {query.isLoading ? (
        <>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={4} withBadge={false} />
        </>
      ) : query.isError && !a ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isRefetching} />
      ) : a ? (
        <>
          <Card>
            <StatusBadge kind="appointment" status={a.status} />
            <KeyValueRow label={t('book.date')} value={formatDate(a.date, 'long')} />
            <KeyValueRow label={t('book.time')} value={formatTime12(a.time)} />
            <KeyValueRow label={t('appointments.reason')} value={a.reason ?? t('appointments.noReason')} />
          </Card>

          <Card>
            <SectionHeader title={t('doctor.appt.patient')} />
            <View style={styles.row}>
              <Avatar name={name} size={48} />
              <AppText variant="heading" style={styles.flex}>
                {name}
              </AppText>
            </View>
            {summary.isLoading ? (
              <SkeletonCard lines={3} withBadge={false} />
            ) : summary.isError && !s ? (
              <ErrorState error={summary.error} onRetry={() => summary.refetch()} retrying={summary.isRefetching} />
            ) : s ? (
              <>
                {/* Only fields the API returns are shown. */}
                {typeof s.age === 'number' ? <KeyValueRow label={t('doctor.appt.age')} value={t('doctor.appt.ageValue', { age: s.age })} /> : null}
                {s.gender ? <KeyValueRow label={t('doctor.appt.gender')} value={s.gender} /> : null}
                {s.phone ? <KeyValueRow label={t('doctor.appt.phone')} value={s.phone} /> : null}
                {s.allergies ? <KeyValueRow label={t('doctor.appt.allergies')} value={s.allergies} /> : null}
                {s.notes ? <KeyValueRow label={t('doctor.appt.notes')} value={s.notes} /> : null}
              </>
            ) : null}
          </Card>

          {a.allowedActions.length ? (
            <View style={styles.actions}>
              <OfflineWriteNote />
              {a.allowedActions.includes('MARK_COMPLETED') ? (
                <Button
                  label={t('doctor.appt.markCompleted')}
                  icon="checkmark-done"
                  onPress={() => setPendingAction('MARK_COMPLETED')}
                  disabled={!online}
                  testID="action-complete"
                />
              ) : null}
              {a.allowedActions.includes('MARK_NO_SHOW') ? (
                <Button
                  label={t('doctor.appt.markNoShow')}
                  variant="outline"
                  icon="person-remove-outline"
                  onPress={() => setPendingAction('MARK_NO_SHOW')}
                  disabled={!online}
                  testID="action-no-show"
                />
              ) : null}
            </View>
          ) : (
            <AppText variant="caption" color="textMuted">
              {t('doctor.appt.noActions')}
            </AppText>
          )}

          <ConfirmSheet
            visible={pendingAction !== null}
            title={pendingAction === 'MARK_NO_SHOW' ? t('doctor.appt.noShowTitle') : t('doctor.appt.completedTitle')}
            body={
              pendingAction === 'MARK_NO_SHOW'
                ? t('doctor.appt.noShowBody', { name })
                : t('doctor.appt.completedBody', { name })
            }
            confirmLabel={pendingAction === 'MARK_NO_SHOW' ? t('doctor.appt.markNoShow') : t('doctor.appt.markCompleted')}
            destructive={pendingAction === 'MARK_NO_SHOW'}
            loading={update.isPending}
            onConfirm={onConfirm}
            onCancel={() => setPendingAction(null)}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  actions: { gap: spacing.sm },
});
