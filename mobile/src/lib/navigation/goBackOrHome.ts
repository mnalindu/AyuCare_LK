import { router, useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/** The public landing page (`src/app/index.tsx`), shown to signed-out users. */
export const LANDING_ROUTE = '/';

/** Spoken label for the Back button on screens reached from the landing page. */
export const BACK_TO_HOME_LABEL = 'Back to home';

/** Go to the previous screen; with no previous screen, go to the landing page. */
export function goBackOrHome(): void {
  if (router.canGoBack()) router.back();
  else router.replace(LANDING_ROUTE);
}

/**
 * Android hardware back does the same as the Back button while the screen is focused, so it never
 * closes the app from this screen. The listener is removed when the screen loses focus.
 */
export function useHardwareBackOrHome(): void {
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goBackOrHome();
      return true;
    });
    return () => sub.remove();
  }, [focused]);
}
