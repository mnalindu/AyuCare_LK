import { Redirect, router } from 'expo-router';

import { AppText, Button, TextField } from '@/components';
import { bookingDraft, useBookingDraft } from '@/features/patient/bookingDraft';
import { BookingStep } from '@/features/patient/BookingStep';
import { REASON_MAX } from '@/features/shared/validation';
import { t } from '@/i18n';

export default function Reason() {
  const draft = useBookingDraft();
  if (!draft.doctor || !draft.date || !draft.time) return <Redirect href="/book" />;
  const tooLong = draft.reason.trim().length > REASON_MAX;

  return (
    <BookingStep
      draft={draft}
      step="reason"
      title={t('book.reason')}
      footer={<Button label={t('common.continue')} onPress={() => router.push('/book/review')} disabled={tooLong} testID="reason-continue" />}
    >
      <TextField
        label={t('book.reason')}
        helper={t('book.reasonHelp')}
        value={draft.reason}
        onChangeText={(v) => bookingDraft.setReason(v)}
        multiline
        maxLength={REASON_MAX}
        optional
        error={tooLong ? t('validation.maxLength', { max: REASON_MAX }) : undefined}
      />
      <AppText variant="caption" color="textMuted" align="right" tabular>
        {`${draft.reason.length}/${REASON_MAX}`}
      </AppText>
    </BookingStep>
  );
}
