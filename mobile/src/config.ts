import Constants from 'expo-constants';

/**
 * Runtime configuration from EXPO_PUBLIC_* variables (inlined at build time).
 * Access them as literal `process.env.EXPO_PUBLIC_*` so Expo can inline them.
 */
const rawApiUrl = process.env.EXPO_PUBLIC_API_URL ?? '';
const rawUseMock = process.env.EXPO_PUBLIC_USE_MOCK;
const rawFailRate = process.env.EXPO_PUBLIC_MOCK_FAIL_RATE;
const rawDirectoryUrl = process.env.EXPO_PUBLIC_DIRECTORY_URL ?? '';
const rawDemoBuild = process.env.EXPO_PUBLIC_DEMO_BUILD;

/**
 * Development override only (`EXPO_PUBLIC_API_URL`, e.g. a local branch backend). Ignored in release
 * builds: requests go to the selected branch's `apiBaseUrl` (see `resolveBaseUrl` in `src/api/client.ts`).
 */
export const API_URL = rawApiUrl.replace(/\/+$/, '');

/** Central hospital directory JSON (chains and branches). Empty = no remote directory. */
export const DIRECTORY_URL = rawDirectoryUrl.trim();

/** Mock mode is on unless explicitly disabled. A production build must set it to false. */
export const USE_MOCK = rawUseMock === undefined || rawUseMock === '' ? true : rawUseMock !== 'false';

/**
 * A demo APK for testers (the CI build): a release build that may show sample data. Only the exact text
 * "true" turns it on, and only together with an explicit EXPO_PUBLIC_USE_MOCK=true, so a store build that
 * forgot to switch mock mode off still stops at start. Store builds never set it; Profile says "Sample data mode".
 */
export function isDemoBuild(demoBuild: string | undefined, useMock: string | undefined): boolean {
  return demoBuild === 'true' && useMock === 'true';
}

export const DEMO_BUILD = isDemoBuild(rawDemoBuild, rawUseMock);

export const MOCK_FAIL_RATE = rawFailRate ? Math.min(1, Math.max(0, Number(rawFailRate) || 0)) : 0;

export const REQUEST_TIMEOUT_MS = 15_000;

export const APP_VERSION: string = Constants.expoConfig?.version ?? '1.0.0';

/** Throws when mock data would ship in a non-dev build that is not a labelled demo build. */
export function assertSafeConfig(isDev: boolean, useMock: boolean = USE_MOCK, demoBuild: boolean = DEMO_BUILD): void {
  if (!isDev && useMock && !demoBuild) {
    throw new Error('Demo mode (EXPO_PUBLIC_USE_MOCK) must be false in a production build.');
  }
}
