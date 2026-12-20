import { mockApi, mockConfig } from '@/api/mock';
import { resetMockDb } from '@/api/mock/db';
import { tokenStore } from '@/session/tokenStore';
import type { MobileRole } from '@/types';

/** A fixed "now": Thursday 10 Dec 2026, 07:00 in Colombo (01:30 UTC). */
export const FIXED_NOW = new Date('2026-12-10T01:30:00Z');

export function setupMock(now: Date = FIXED_NOW): void {
  // Pin only `Date` so screens (which read the real clock) agree with the seeded mock data;
  // timers stay real so waitFor and query retries behave normally.
  jest.useFakeTimers({
    now,
    doNotFake: [
      'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame',
      'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'setImmediate',
      'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout',
    ],
  });
  mockConfig.latencyMs = [0, 0];
  mockConfig.failRate = 0;
  mockConfig.autoAdvanceMs = 0;
  mockConfig.now = () => now;
  resetMockDb(now);
}

/** The app has one role (PATIENT); the argument keeps the test text readable. */
export async function signInAs(_role: MobileRole): Promise<void> {
  const res = await mockApi.auth.demoLogin();
  await tokenStore.save({ accessToken: res.accessToken, refreshToken: res.refreshToken }, res.user);
}

export async function signInWithEmail(email: string): Promise<void> {
  const res = await mockApi.auth.login({ email, password: 'any-password-1' });
  await tokenStore.save({ accessToken: res.accessToken, refreshToken: res.refreshToken }, res.user);
}
