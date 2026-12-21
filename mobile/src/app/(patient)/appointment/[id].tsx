import { router, useLocalSearchParams } from 'expo-router';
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
  TextField,
  useToast,
} from '@/components';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { doctorTitle, StatusTimeline } from '@/features/patient/components';
import { useAppointment, useCancelAppointment } from '@/features/patient/hooks';
import { VisitExtras } from '@/features/patient/VisitExtras';
import { REASON_MAX } from '@/features/shared/validation';
import { t } from '@/i18n';
import { formatDate, formatTime12, todayColombo } from '@/lib/datetime';
import { useIsOnline } from '@/lib/hooks';
import { spacing } from '@/theme';

export default function AppointmentDetail() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useAppointment(id);
  const cancel = useCancelAppointment();
  const toast = useToast();
  const online = useIsOnline();
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');

  const a = query.data;

  const onConfirmCancel = () => {
    if (!a || cancel.isPending) return;
    cancel.mutate(
      { id: a.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          setConfirming(false);
          setReason('');
          toast.show(t('appointments.cancelled.toast'));
        },
        onError: (e) => {
          setConfirming(false);
          toast.show(errorMessage(e), 'error');
        },
      },
    );
  };

  const onBookAgain = () => {
    if (!a) return;
    // Same doctor; date, time and reason start empty.
    bookingDraft.startBooking();
    bookingDraft.setDoctor(a.doctor);
    router.push('/book/date');
  };

  const onReschedule = () => {
    if (!a) return;
    bookingDraft.startReschedule(a);
    router.push('/book/date');
  };

  return (
    <Screen edges={['left', 'right']} refreshing={query.isRefetching && !query.isLoading} onRefresh={() => query.refetch()}>
      {query.isLoading ? (
        <>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={3} withBadge={false} />
        </>
      ) : query.isError && !a ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isRefetching} />
      ) : a ? (
        <>
          <Card>
            <View style={styles.row}>
              <Avatar name={a.doctor.fullName} size={56} />
              <View style={styles.flex}>
                <AppText variant="heading">{doctorTitle(a.doctor.fullName)}</AppText>
                <AppText variant="body" color="textMuted">
                  {a.doctor.specialty}
                </AppText>
              </View>
            </View>
            <Button
              label={t('doctor.page')}
              variant="ghost"
              icon="person-outline"
              block={false}
              onPress={() => router.push({ pathname: '/doctors/[id]', params: { id: a.doctor.id } })}
            />
            <StatusBadge kind="appointment" status={a.status} />
            <KeyValueRow label={t('book.date')} value={formatDate(a.date, 'long')} />
            <KeyValueRow label={t('book.time')} value={formatTime12(a.time)} />
            <KeyValueRow label={t('appointments.reason')} value={a.reason ?? t('appointments.noReason')} />
          </Card>

          <VisitExtras appointment={a} />

          {a.status === 'COMPLETED' || a.status === 'CANCELLED' || a.status === 'NO_SHOW' ? (
            <Button label={t('appointments.bookAgain')} variant="secondary" icon="repeat-outline" onPress={onBookAgain} />
          ) : null}

          {a.history?.length ? (
            <Card>
              <SectionHeader title={t('appointments.timeline')} />
              <StatusTimeline events={a.history} />
            </Card>
          ) : null}

          <Card tone="muted">
            <AppText variant="subheading">{t('appointments.clinicInfo')}</AppText>
            <AppText variant="body" color="textMuted">
              {t('appointments.clinicInfoBody')}
            </AppText>
          </Card>

          {a.date === todayColombo() && (a.status === 'CHECKED_IN' || a.status === 'CONFIRMED' || a.status === 'IN_CONSULTATION') ? (
            <Button label={t('home.viewQueue')} variant="secondary" icon="people-outline" onPress={() => router.push('/queue')} />
          ) : null}

          {a.canReschedule || a.canCancel ? (
            <View style={styles.actions}>
              <OfflineWriteNote />
              {a.canReschedule ? (
                <Button
                  label={t('appointments.reschedule')}
                  variant="outline"
                  icon="swap-horizontal"
                  onPress={onReschedule}
                  disabled={!online}
                />
              ) : null}
              {a.canCancel ? (
                <Button
                  label={t('appointments.cancel')}
                  variant="destructive"
                  icon="close-circle-outline"
                  onPress={() => setConfirming(true)}
                  disabled={!online}
                  testID="cancel-appointment"
                />
              ) : null}
            </View>
          ) : a.status === 'REQUESTED' || a.status === 'CONFIRMED' ? (
            <AppText variant="caption" color="textMuted">
              {t('appointments.noChanges')}
            </AppText>
          ) : null}

          <ConfirmSheet
            visible={confirming}
            title={t('appointments.cancelTitle')}
            body={t('appointments.cancelBody', {
              doctor: a.doctor.fullName,
              date: formatDate(a.date, 'medium'),
              time: formatTime12(a.time),
            })}
            confirmLabel={t('appointments.cancelConfirm')}
            cancelLabel={t('appointments.cancelKeep')}
            destructive
            loading={cancel.isPending}
            onConfirm={onConfirmCancel}
            onCancel={() => setConfirming(false)}
          >
            <TextField
              label={t('appointments.cancelReason')}
              value={reason}
              onChangeText={setReason}
              maxLength={REASON_MAX}
              optional
            />
          </ConfirmSheet>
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
