import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components';
import { CACHE_MAX_AGE_MS, createQueryClient, queryPersister, shouldPersistQuery, wireReactNativeManagers } from '@/lib/queryClient';
import { SessionProvider } from '@/session/session';
import { fontFamily, ThemeProvider, useTheme } from '@/theme';
import { useAppFonts } from '@/theme/fonts';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
wireReactNativeManagers();

const queryClient = createQueryClient();

/** Stack + navigation theme that follow the app theme. Hides the splash once the saved theme is read. */
function ThemedRoot() {
  const { colors, scheme, ready } = useTheme();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  const navTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.textStrong,
        border: colors.border,
        notification: colors.danger,
      },
    };
  }, [scheme, colors]);

  if (!ready) return null;

  return (
    <NavigationThemeProvider value={navTheme}>
      <ToastProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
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
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  const fontsReady = useAppFonts();

  if (!fontsReady) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider manageSystemUI>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister: queryPersister,
            maxAge: CACHE_MAX_AGE_MS,
            dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
          }}
        >
          <SessionProvider>
            <ThemedRoot />
          </SessionProvider>
        </PersistQueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
