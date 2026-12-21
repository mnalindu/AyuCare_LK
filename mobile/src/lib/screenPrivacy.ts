import * as ScreenCapture from 'expo-screen-capture';
import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * First route part of every page with health data, bills or the visit pass. `appointment` shows the reason for
 * the visit. A new private page under one
 * of these is protected without any work in the page itself.
 */
const PRIVATE_ROUTES: ReadonlySet<string> = new Set([
  'health',
  'visits',
  'prescriptions',
  'labs',
  'reminders',
  'tracker',
  'pharmacy',
  'bills',
  'pass',
  'appointment',
]);
/** Booking pages that ask for or show the reason for the visit. */
const PRIVATE_BOOKING_PAGES: ReadonlySet<string> = new Set(['reason', 'review']);

/** `segments` as given by expo-router, e.g. `['(patient)', 'visits', '[id]']`. */
export function isPrivateRoute(segments: readonly string[]): boolean {
  if (segments[0] !== '(patient)') return false;
  const [page, next] = segments.slice(1).filter((s) => !s.startsWith('('));
  if (page === undefined) return false;
  return PRIVATE_ROUTES.has(page) || (page === 'book' && next !== undefined && PRIVATE_BOOKING_PAGES.has(next));
}

const CAPTURE_TAG = 'ayucare-private';
const ignore = () => undefined;

/**
 * Blocks screenshots and recordings and hides the app-switcher preview while `on`. Android does both with
 * one window flag; iOS needs the second call. A phone that cannot do it keeps working.
 */
export function useScreenPrivacy(on: boolean): void {
  useEffect(() => {
    if (!on || Platform.OS === 'web') return;
    ScreenCapture.preventScreenCaptureAsync(CAPTURE_TAG).catch(ignore);
    if (Platform.OS === 'ios') ScreenCapture.enableAppSwitcherProtectionAsync(1).catch(ignore);
    return () => {
      ScreenCapture.allowScreenCaptureAsync(CAPTURE_TAG).catch(ignore);
      if (Platform.OS === 'ios') ScreenCapture.disableAppSwitcherProtectionAsync().catch(ignore);
    };
  }, [on]);
}
