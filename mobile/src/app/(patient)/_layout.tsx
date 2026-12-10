import { Stack } from 'expo-router';

import { stackScreenOptions } from '@/features/shared/navigation';
import { t } from '@/i18n';
import { RequireRole } from '@/session/guards';

export default function PatientLayout() {
  return (
    <RequireRole role="PATIENT">
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="appointment/[id]" options={{ title: t('appointments.detailTitle') }} />
        <Stack.Screen name="book" options={{ headerShown: false }} />
      </Stack>
    </RequireRole>
  );
}
