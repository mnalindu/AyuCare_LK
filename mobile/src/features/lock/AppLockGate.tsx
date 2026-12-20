import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { useSession } from '@/session/session';
import { useTheme } from '@/theme';

import { LockScreen } from './LockScreen';
import { useLockSettings } from './store';

/** Longer than this in the background and the app asks again. */
export const LOCK_AFTER_MS = 60_000;

export type AppLockGateProps = {
  children: ReactNode;
  /** Wait with the phone's unlock page, for example while the opening animation plays. */
  paused?: boolean;
};

/**
 * Keeps the app closed until the phone's owner unlocks it: at start with a saved session, and after more
 * than a minute in the background. While locked the app is not rendered at all, so no page, dialog or
 * chat can be seen or read by a screen reader.
 */
export function AppLockGate({ children, paused = false }: AppLockGateProps) {
  const { colors } = useTheme();
  const { status, signInCount } = useSession();
  const { appLock, ready } = useLockSettings();
  const [unlocked, setUnlocked] = useState(false);
  const [seenSignIns, setSeenSignIns] = useState(signInCount);
  const [away, setAway] = useState(false);
  const leftAt = useRef<number | null>(null);

  // Only a sign-in with the password counts as an unlock. A session opened from the phone's storage, also
  // after choosing a hospital, still has to be unlocked.
  if (signInCount !== seenSignIns) {
    setSeenSignIns(signInCount);
    setUnlocked(true);
  } else if (status === 'signedOut' && unlocked) {
    setUnlocked(false);
  } else if (ready && !appLock && status === 'signedIn' && !unlocked) {
    // Turning the lock on later does not lock the page the patient is on.
    setUnlocked(true);
  }

  const active = ready && appLock && status === 'signedIn';
  const locked = active && !unlocked;

  useEffect(() => {
    if (!active || locked) {
      // The phone's own PIN page can put the app in the background; that time does not count.
      leftAt.current = null;
      return;
    }
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        const left = leftAt.current;
        leftAt.current = null;
        const gone = left === null ? 0 : Date.now() - left;
        // A clock that was turned back also locks.
        if (gone > LOCK_AFTER_MS || gone < 0) setUnlocked(false);
        setAway(false);
      } else if (next === 'background') {
        leftAt.current ??= Date.now();
        setAway(true);
      }
    });
    return () => subscription.remove();
  }, [active, locked]);

  // Until the setting and the session are known, nothing is shown.
  if ((!ready && status !== 'signedOut') || (appLock && status === 'loading')) return <View style={[styles.fill, { backgroundColor: colors.background }]} />;
  if (locked) return <LockScreen paused={paused} onUnlocked={() => setUnlocked(true)} />;
  return (
    <>
      {children}
      {away && active ? (
        <View testID="app-lock-cover" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
