import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/features/shared/navigation';
import { useBookingDraft } from '@/features/patient/bookingDraft';
import { t } from '@/i18n';

export default function BookLayout() {
  const stackScreenOptions = useStackScreenOptions();
  const draft = useBookingDraft();
  const title = draft.mode === 'reschedule' ? t('book.rescheduleTitle') : t('book.title');
  return (
    <Stack screenOptions={{ ...stackScreenOptions, title }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="date" />
      <Stack.Screen name="time" />
      <Stack.Screen name="reason" />
      <Stack.Screen name="review" />
      <Stack.Screen name="success" options={{ headerBackVisible: false, gestureEnabled: false }} />
    </Stack>
  );
}
