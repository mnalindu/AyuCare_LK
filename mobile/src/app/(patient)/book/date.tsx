import { Redirect, router } from 'expo-router';

import { Button, DateStrip, ErrorState, Skeleton } from '@/components';
import { bookingDraft, useBookingDraft } from '@/features/patient/bookingDraft';
import { BookingStep } from '@/features/patient/BookingStep';
import { useAvailability } from '@/features/patient/hooks';
import { t } from '@/i18n';
import { addDays, todayColombo } from '@/lib/datetime';

const DAYS = 14;

export default function ChooseDate() {
  const draft = useBookingDraft();
  const today = todayColombo();
  const to = addDays(today, DAYS - 1);
  const availability = useAvailability(draft.doctor?.id ?? null, today, to);

  if (!draft.doctor) return <Redirect href="/book" />;

  const dates = Array.from({ length: DAYS }, (_, i) => addDays(today, i));
  const free = new Map((availability.data ?? []).map((d) => [d.date, d.freeCount]));

  return (
    <BookingStep
      draft={draft}
      step="date"
      title={t('book.chooseDate')}
      refreshing={availability.isRefetching && !availability.isLoading}
      onRefresh={() => availability.refetch()}
      footer={
        <Button
          label={t('common.continue')}
          onPress={() => router.push('/book/time')}
          disabled={!draft.date || (free.get(draft.date) ?? 0) === 0}
          testID="date-continue"
        />
      }
    >
      {availability.isLoading ? (
        <Skeleton height={80} rounded={12} />
      ) : availability.isError && !availability.data ? (
        <ErrorState error={availability.error} onRetry={() => availability.refetch()} retrying={availability.isRefetching} />
      ) : (
        <DateStrip
          dates={dates}
          selected={draft.date}
          onSelect={(date) => {
            bookingDraft.setDate(date);
            router.push('/book/time');
          }}
          isDisabled={(date) => (free.get(date) ?? 0) === 0}
          caption={(date) => {
            const n = free.get(date) ?? 0;
            return n > 0 ? t('doctor.schedule.free', { count: n }) : '—';
          }}
        />
      )}
    </BookingStep>
  );
}
