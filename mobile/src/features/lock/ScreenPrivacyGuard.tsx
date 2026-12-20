import { useSegments } from 'expo-router';

import { isPrivateRoute, useScreenPrivacy } from '@/lib/screenPrivacy';
import { useSession } from '@/session/session';

import { useLockSettings } from './store';

/**
 * Mounted once by the root layout. Protects private pages while they are open, and the whole signed-in app
 * while app lock is on. The patient can turn it off in Profile.
 */
export function ScreenPrivacyGuard() {
  const segments = useSegments();
  const { status } = useSession();
  const { appLock, screenPrivacy } = useLockSettings();
  useScreenPrivacy(screenPrivacy && (isPrivateRoute(segments) || (appLock && status === 'signedIn')));
  return null;
}
