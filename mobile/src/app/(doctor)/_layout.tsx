import { Stack } from 'expo-router';

import { stackScreenOptions } from '@/features/shared/navigation';
import { t } from '@/i18n';
import { RequireRole } from '@/session/guards';

export default function DoctorLayout() {
  return (
    <RequireRole role="DOCTOR">
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="doctor/(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="doctor/appointments/index" options={{ title: t('doctor.appts.title') }} />
        <Stack.Screen name="doctor/appointments/[id]" options={{ title: t('doctor.appt.detail') }} />
      </Stack>
    </RequireRole>
  );
}
