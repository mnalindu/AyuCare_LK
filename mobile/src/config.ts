import Constants from 'expo-constants';

/**
 * Runtime configuration from EXPO_PUBLIC_* variables (inlined at build time).
 * Access them as literal `process.env.EXPO_PUBLIC_*` so Expo can inline them.
 */
const rawApiUrl = process.env.EXPO_PUBLIC_API_URL ?? '';
const rawUseMock = process.env.EXPO_PUBLIC_USE_MOCK;
const rawFailRate = process.env.EXPO_PUBLIC_MOCK_FAIL_RATE;
const rawDirectoryUrl = process.env.EXPO_PUBLIC_DIRECTORY_URL ?? '';

/**
 * Development override only (`EXPO_PUBLIC_API_URL`, e.g. a local branch backend). Ignored in release
 * builds: requests go to the selected branch's `apiBaseUrl` (see `resolveBaseUrl` in `src/api/client.ts`).
 */
export const API_URL = rawApiUrl.replace(/\/+$/, '');

/** Central hospital directory JSON (chains and branches). Empty = no remote directory. */
export const DIRECTORY_URL = rawDirectoryUrl.trim();

/** Mock mode is on unless explicitly disabled. A production build must set it to false. */
export const USE_MOCK = rawUseMock === undefined || rawUseMock === '' ? true : rawUseMock !== 'false';

export const MOCK_FAIL_RATE = rawFailRate ? Math.min(1, Math.max(0, Number(rawFailRate) || 0)) : 0;

export const REQUEST_TIMEOUT_MS = 15_000;

export const APP_VERSION: string = Constants.expoConfig?.version ?? '1.0.0';

/** Throws when mock data would ship in a non-dev build. */
export function assertSafeConfig(isDev: boolean, useMock: boolean = USE_MOCK): void {
  if (!isDev && useMock) {
    throw new Error('Demo mode (EXPO_PUBLIC_USE_MOCK) must be false in a production build.');
  }
}
