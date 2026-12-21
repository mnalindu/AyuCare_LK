import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { VisitReminderSync } from '@/features/patient/VisitReminderSync';
import { useStackScreenOptions } from '@/features/shared/navigation';
import { t } from '@/i18n';
import { cleanOldDocuments } from '@/lib/printDocument';
import { RequireRole } from '@/session/guards';

export default function PatientLayout() {
  // No PDF with health data stays on the phone: cleaned when the signed-in part opens and when it closes.
  useEffect(() => {
    cleanOldDocuments();
    return cleanOldDocuments;
  }, []);
  const screenOptions = useStackScreenOptions();
  return (
    <RequireRole role="PATIENT">
      <VisitReminderSync />
      <Stack screenOptions={screenOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="appointment/[id]" options={{ title: t('appointments.detailTitle') }} />
        <Stack.Screen name="doctors/[id]" options={{ title: t('doctor.title') }} />
        <Stack.Screen name="hospital/index" options={{ title: t('hospital.title') }} />
        <Stack.Screen name="visits/index" options={{ title: t('health.visits') }} />
        <Stack.Screen name="prescriptions/index" options={{ title: t('health.prescriptions') }} />
        <Stack.Screen name="labs/index" options={{ title: t('health.labs') }} />
        <Stack.Screen name="reminders/index" options={{ title: t('health.reminders') }} />
        <Stack.Screen name="tracker/index" options={{ title: t('health.tracker') }} />
        <Stack.Screen name="pharmacy/index" options={{ title: t('hospital.tile.pharmacy') }} />
        <Stack.Screen name="bills/index" options={{ title: t('hospital.tile.bills') }} />
        <Stack.Screen name="book" options={{ headerShown: false }} />
      </Stack>
    </RequireRole>
  );
}
