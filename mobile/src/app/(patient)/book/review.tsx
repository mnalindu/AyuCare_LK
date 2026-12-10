import { useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { isApiError } from '@/api';
import { errorMessage } from '@/api/errors';
import { AppText, Button, Card, KeyValueRow, OfflineWriteNote } from '@/components';
import { bookingDraft, useBookingDraft } from '@/features/patient/bookingDraft';
import { BookingStep } from '@/features/patient/BookingStep';
import { doctorTitle } from '@/features/patient/components';
import { useBookAppointment, useRescheduleAppointment } from '@/features/patient/hooks';
import { t } from '@/i18n';
import { formatDate, formatTime12 } from '@/lib/datetime';
import { useIsOnline } from '@/lib/hooks';
import { createThemedStyles, radius, spacing } from '@/theme';

export default function Review() {
  const styles = useStyles();
  const draft = useBookingDraft();
  const book = useBookAppointment();
  const reschedule = useRescheduleAppointment();
  const qc = useQueryClient();
  const online = useIsOnline();
  const [error, setError] = useState<string | null>(null);

  if (!draft.doctor || !draft.date || !draft.time) return <Redirect href="/book" />;
  const { doctor, date, time } = draft;
  const pending = book.isPending || reschedule.isPending;

  const onError = (e: unknown) => {
    if (isApiError(e) && e.code === 'CONFLICT' && e.reason === 'SLOT_TAKEN') {
      qc.invalidateQueries({ queryKey: ['patient', 'slots'] }).catch(() => undefined);
      bookingDraft.slotTaken(t('book.slotTaken'));
      router.dismissTo('/book/time');
      return;
    }
    setError(errorMessage(e));
  };

  const onConfirm = () => {
    if (pending) return;
    setError(null);
    if (draft.mode === 'reschedule' && draft.appointmentId) {
      reschedule.mutate(
        { id: draft.appointmentId, date, time },
        { onSuccess: (a) => router.replace({ pathname: '/book/success', params: { id: a.id, mode: 'reschedule' } }), onError },
      );
    } else {
      book.mutate(
        { doctorId: doctor.id, date, time, reason: draft.reason.trim() || undefined },
        { onSuccess: (a) => router.replace({ pathname: '/book/success', params: { id: a.id, mode: 'book' } }), onError },
      );
    }
  };

  return (
    <BookingStep
      draft={draft}
      step="review"
      title={t('book.review')}
      footer={
        <>
          <OfflineWriteNote />
          <Button
            label={draft.mode === 'reschedule' ? t('book.confirmReschedule') : t('book.confirm')}
            onPress={onConfirm}
            loading={pending}
            disabled={!online}
            testID="confirm-booking"
          />
        </>
      }
    >
      <Card>
        <KeyValueRow label={t('book.doctor')} value={`${doctorTitle(doctor.fullName)}, ${doctor.specialty}`} />
        <KeyValueRow label={t('book.date')} value={formatDate(date, 'long')} />
        <KeyValueRow label={t('book.time')} value={formatTime12(time)} />
        {draft.mode === 'book' ? (
          <KeyValueRow label={t('book.reason')} value={draft.reason.trim() || t('appointments.noReason')} />
        ) : null}
      </Card>
      {error ? (
        <View style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          <AppText variant="label" color="danger">
            {error}
          </AppText>
        </View>
      ) : null}
    </BookingStep>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  error: { backgroundColor: colors.dangerBg, borderRadius: radius.input, padding: spacing.md },
}));
