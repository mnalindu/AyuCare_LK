import { Redirect, router } from 'expo-router';
import { View } from 'react-native';

import { AppText, Button, EmptyState, ErrorState, SkeletonCard, SlotGrid } from '@/components';
import { bookingDraft, useBookingDraft } from '@/features/patient/bookingDraft';
import { BookingStep } from '@/features/patient/BookingStep';
import { useSlots } from '@/features/patient/hooks';
import { t } from '@/i18n';
import { formatDate } from '@/lib/datetime';
import { createThemedStyles, radius, spacing } from '@/theme';

export default function ChooseTime() {
  const styles = useStyles();
  const draft = useBookingDraft();
  const slots = useSlots(draft.doctor?.id ?? null, draft.date);

  if (!draft.doctor) return <Redirect href="/book" />;
  if (!draft.date) return <Redirect href="/book/date" />;

  const next = () => router.push(draft.mode === 'book' ? '/book/reason' : '/book/review');
  const selectedStillFree = slots.data?.some((s) => s.time === draft.time && s.available) ?? false;

  return (
    <BookingStep
      draft={draft}
      step="time"
      title={t('book.chooseTime')}
      refreshing={slots.isRefetching && !slots.isLoading}
      onRefresh={() => slots.refetch()}
      footer={<Button label={t('common.continue')} onPress={next} disabled={!draft.time || !selectedStillFree} testID="time-continue" />}
    >
      <AppText variant="subheading">{formatDate(draft.date, 'long')}</AppText>
      {draft.notice ? (
        <View style={styles.notice} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          <AppText variant="label" color="warning">
            {draft.notice}
          </AppText>
        </View>
      ) : null}
      {slots.isLoading ? (
        <SkeletonCard lines={3} withBadge={false} />
      ) : slots.isError && !slots.data ? (
        <ErrorState error={slots.error} onRetry={() => slots.refetch()} retrying={slots.isRefetching} />
      ) : !slots.data?.some((s) => s.available) ? (
        <EmptyState
          title={t('book.noSlots')}
          body={t('book.noSlotsBody')}
          icon="time-outline"
          actionLabel={t('book.chooseDate')}
          onAction={() => router.back()}
        />
      ) : (
        <SlotGrid slots={slots.data} selected={draft.time} onSelect={(time) => bookingDraft.setTime(time)} />
      )}
    </BookingStep>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  notice: { backgroundColor: colors.warningBg, borderRadius: radius.input, padding: spacing.md },
}));
