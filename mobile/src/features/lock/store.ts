import * as SecureStore from 'expo-secure-store';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/** Settings of this phone, kept only in SecureStore. */
export const LOCK_KEYS = {
  appLock: 'ayucare.appLock',
  offered: 'ayucare.appLockOffered',
  screenPrivacy: 'ayucare.screenPrivacy',
} as const;

export type LockSettings = {
  /** Ask for the phone's lock at start and after a minute in the background. Off by default. */
  appLock: boolean;
  /** App lock was already offered once on this phone. */
  offered: boolean;
  /** Block screen capture on private screens. On by default. */
  screenPrivacy: boolean;
  /** The saved settings have been read. */
  ready: boolean;
};

const INITIAL: LockSettings = { appLock: false, offered: false, screenPrivacy: true, ready: false };

let state = INITIAL;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function setState(change: Partial<LockSettings>): void {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** When a setting cannot be read, the safe side is used: locked, not offered again, capture blocked. */
async function read(key: string, whenUnreadable: string): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return whenUnreadable;
  }
}

async function write(key: string, value: string): Promise<void> {
  if (Platform.OS !== 'web') await SecureStore.setItemAsync(key, value);
}

export function loadLockSettings(): Promise<void> {
  if (state.ready) return Promise.resolve();
  loading ??= (async () => {
    const [appLock, offered, screenPrivacy] = await Promise.all([
      read(LOCK_KEYS.appLock, 'on'),
      read(LOCK_KEYS.offered, 'yes'),
      read(LOCK_KEYS.screenPrivacy, 'on'),
    ]);
    loading = null;
    setState({ appLock: appLock === 'on', offered: offered === 'yes', screenPrivacy: screenPrivacy !== 'off', ready: true });
  })();
  return loading;
}

export function useLockSettings(): LockSettings {
  const settings = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (!settings.ready) loadLockSettings().catch(() => undefined);
  }, [settings.ready]);
  return settings;
}

/** Saves first, then shows: a setting that was not saved is never shown as changed. */
export async function saveAppLock(on: boolean): Promise<void> {
  await write(LOCK_KEYS.appLock, on ? 'on' : 'off');
  setState({ appLock: on });
}

export async function saveScreenPrivacy(on: boolean): Promise<void> {
  await write(LOCK_KEYS.screenPrivacy, on ? 'on' : 'off');
  setState({ screenPrivacy: on });
}

export async function saveLockOffered(): Promise<void> {
  setState({ offered: true });
  try {
    await write(LOCK_KEYS.offered, 'yes');
  } catch {
    // Offered again at the next start.
  }
}

/** Tests only: as after a restart. */
export function resetLockStoreForTests(): void {
  loading = null;
  state = INITIAL;
}
