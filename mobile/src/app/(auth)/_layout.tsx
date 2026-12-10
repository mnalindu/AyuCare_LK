import { Redirect, Stack } from 'expo-router';
import { useEffect } from 'react';

import { t } from '@/i18n';
import { homeFor } from '@/session/guards';
import { clearPostSignInTarget, peekPostSignInTarget } from '@/session/intent';
import { useSession } from '@/session/session';
import { useStackScreenOptions } from '@/features/shared/navigation';

export default function AuthLayout() {
  const { status, user } = useSession();
  const stackOptions = useStackScreenOptions();
  const signedIn = status === 'signedIn' && user !== null;
  // "Book an appointment" pressed while signed out: continue to booking after a patient signs in.
  const target = signedIn && user?.role === 'PATIENT' ? peekPostSignInTarget() : null;
  useEffect(() => {
    if (signedIn) clearPostSignInTarget();
  }, [signedIn]);
  if (signedIn && user) return <Redirect href={target ?? homeFor(user.role)} />;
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
