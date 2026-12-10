import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/features/shared/navigation';
import { t } from '@/i18n';
import { RequireRole } from '@/session/guards';

export default function DoctorLayout() {
  const screenOptions = useStackScreenOptions();
  return (
    <RequireRole role="DOCTOR">
      <Stack screenOptions={screenOptions}>
        <Stack.Screen name="doctor/(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="doctor/appointments/index" options={{ title: t('doctor.appts.title') }} />
        <Stack.Screen name="doctor/appointments/[id]" options={{ title: t('doctor.appt.detail') }} />
      </Stack>
    </RequireRole>
  );
}
