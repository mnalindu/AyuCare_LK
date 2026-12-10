import { Redirect, Stack } from 'expo-router';

import { t } from '@/i18n';
import { homeFor } from '@/session/guards';
import { useSession } from '@/session/session';
import { useStackScreenOptions } from '@/features/shared/navigation';

export default function AuthLayout() {
  const { status, user } = useSession();
  const stackOptions = useStackScreenOptions();
  if (status === 'signedIn' && user) return <Redirect href={homeFor(user.role)} />;
  return (
    <Stack
      screenOptions={stackOptions}
    >
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ title: t('register.title') }} />
      <Stack.Screen name="forgot-password" options={{ title: t('forgot.title') }} />
    </Stack>
  );
}
