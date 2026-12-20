import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedSplash, hasSplashPlayed, markSplashPlayed, ToastProvider } from '@/components';
import { CACHE_MAX_AGE_MS, createQueryClient, queryPersister, shouldPersistQuery, wireReactNativeManagers } from '@/lib/queryClient';
import { t } from '@/i18n';
import { SessionProvider } from '@/session/session';
import { fontFamily, ThemeProvider, useTheme } from '@/theme';
import { useAppFonts } from '@/theme/fonts';
import { AssistantLauncher } from '@/components/assistant';
import { AssistantProvider } from '@/features/assistant/store';
import { AppLockGate } from '@/features/lock/AppLockGate';
import { AppLockOffer } from '@/features/lock/AppLockOffer';
import { ScreenPrivacyGuard } from '@/features/lock/ScreenPrivacyGuard';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
wireReactNativeManagers();

const queryClient = createQueryClient();

function hideNativeSplash() {
  SplashScreen.hideAsync().catch(() => undefined);
}

/**
 * Stack + navigation theme that follow the app theme. The native splash stays up until fonts and
 * the saved theme are ready; then the AnimatedSplash mounts and hides it on its first frame (no
 * flicker). The animation plays once per cold start.
 */
function ThemedRoot() {
  const { colors, scheme, ready } = useTheme();
  const [splashVisible, setSplashVisible] = useState(() => !hasSplashPlayed());

  useEffect(() => {
    if (ready && !splashVisible) hideNativeSplash();
  }, [ready, splashVisible]);

  const onSplashFinish = () => {
    markSplashPlayed();
    setSplashVisible(false);
  };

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
      <View style={styles.root}>
        <ScreenPrivacyGuard />
        <AppLockGate paused={splashVisible}>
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
                animation: 'slide_from_right',
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(patient)" />
              <Stack.Screen name="privacy" options={{ headerShown: true, title: t('privacy.title') }} />
              <Stack.Screen name="credits" options={{ headerShown: true, title: t('credits.title') }} />
              <Stack.Screen name="branch-picker" options={{ headerShown: false, title: t('branch.title') }} />
              <Stack.Screen name="search" options={{ headerShown: false, title: t('search.title'), animation: 'fade' }} />
              <Stack.Screen name="change-password" options={{ headerShown: true, title: t('password.changeTitle') }} />
              <Stack.Screen name="_gallery" options={{ headerShown: true, title: 'Component gallery' }} />
            </Stack>
            <AppLockOffer paused={splashVisible} />
          </ToastProvider>
          <AssistantLauncher splashVisible={splashVisible} />
        </AppLockGate>
        {splashVisible ? <AnimatedSplash onFirstFrame={hideNativeSplash} onFinish={onSplashFinish} /> : null}
      </View>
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
            <AssistantProvider>
            <ThemedRoot />
            </AssistantProvider>
          </SessionProvider>
        </PersistQueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
