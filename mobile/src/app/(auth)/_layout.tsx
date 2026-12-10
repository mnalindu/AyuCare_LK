import { Redirect, Stack } from 'expo-router';

import { t } from '@/i18n';
import { homeFor } from '@/session/guards';
import { useSession } from '@/session/session';
import { colors, fontFamily } from '@/theme';

export default function AuthLayout() {
  const { status, user } = useSession();
  if (status === 'signedIn' && user) return <Redirect href={homeFor(user.role)} />;
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTintColor: colors.primary,
        headerTitleStyle: { fontFamily: fontFamily.headingSemi, color: colors.textStrong },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ title: t('register.title') }} />
      <Stack.Screen name="forgot-password" options={{ title: t('forgot.title') }} />
    </Stack>
  );
}
