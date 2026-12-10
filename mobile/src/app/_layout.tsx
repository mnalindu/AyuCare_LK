import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components';
import { CACHE_MAX_AGE_MS, createQueryClient, queryPersister, shouldPersistQuery, wireReactNativeManagers } from '@/lib/queryClient';
import { SessionProvider } from '@/session/session';
import { colors, fontFamily } from '@/theme';
import { useAppFonts } from '@/theme/fonts';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
wireReactNativeManagers();

const queryClient = createQueryClient();

export default function RootLayout() {
  const fontsReady = useAppFonts();

  useEffect(() => {
    if (fontsReady) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsReady]);

  if (!fontsReady) return null;

  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister: queryPersister,
          maxAge: CACHE_MAX_AGE_MS,
          dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
        }}
      >
        <SessionProvider>
          <ToastProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.canvas },
                headerTintColor: colors.primary,
                headerTitleStyle: { fontFamily: fontFamily.headingSemi, color: colors.textStrong },
                headerStyle: { backgroundColor: colors.surface },
                headerShadowVisible: false,
                headerBackButtonDisplayMode: 'minimal',
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(patient)" />
              <Stack.Screen name="(doctor)" />
              <Stack.Screen name="privacy" options={{ headerShown: true, title: 'Privacy notice' }} />
              <Stack.Screen name="change-password" options={{ headerShown: true, title: 'Change password' }} />
              <Stack.Screen name="_gallery" options={{ headerShown: true, title: 'Component gallery' }} />
            </Stack>
          </ToastProvider>
        </SessionProvider>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
