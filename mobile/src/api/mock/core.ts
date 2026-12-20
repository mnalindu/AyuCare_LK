/** Shared parts of the demo server: settings, errors and "who is asking". Used by every mock adapter. */
import { MOCK_FAIL_RATE } from '@/config';
import { nowTimeColombo, todayColombo } from '@/lib/datetime';
import { selectedBranchId } from '@/session/branch';
import { sanitizeKeyPart, tokenStore } from '@/session/tokenStore';
import type { LoginResult } from '@/types';

import { ApiError } from '../errors';
import { getDb, type MockUser } from './db';

export const mockConfig = {
  latencyMs: [250, 600] as [number, number],
  failRate: MOCK_FAIL_RATE,
  /** Patient demo: the demo doctor's queue moves one step every this many ms. 0 disables. */
  autoAdvanceMs: 20_000,
  /** Demo pharmacy: an order moves one step (accepted, then ready) every this many ms. 0 disables. */
  orderStepMs: 30_000,
  now: (): Date => new Date(),
};

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export async function simulate(): Promise<void> {
  const [min, max] = mockConfig.latencyMs;
  const ms = min + Math.random() * Math.max(0, max - min);
  if (ms > 0) await new Promise((r) => setTimeout(r, ms));
  if (mockConfig.failRate > 0 && Math.random() < mockConfig.failRate) {
    throw new ApiError(503, 'SERVER', 'Simulated server error');
  }
}

export function conflict(message: string, reason: string): never {
  throw new ApiError(409, 'CONFLICT', message, reason);
}

export function notFound(): never {
  throw new ApiError(404, 'NOT_FOUND', 'Not found');
}

export function badRequest(message: string): never {
  throw new ApiError(400, 'BAD_REQUEST', message);
}

// ---------- caller resolution (server-side scoping) ----------

/** Branch tag inside mock tokens: a token issued by one branch is rejected by every other branch. */
export function branchTag(): string {
  return sanitizeKeyPart(selectedBranchId()).replace(/\./g, '_');
}

export function tokenFor(user: MockUser): LoginResult {
  return {
    accessToken: `mock-access.${user.id}.${Date.now()}.${branchTag()}`,
    refreshToken: `mock-refresh.${user.id}.${branchTag()}`,
    user: { id: user.id, role: user.role, fullName: user.fullName },
  };
}

export function currentUser(): MockUser {
  const token = tokenStore.getAccessToken();
  const parts = token?.startsWith('mock-access.') ? token.split('.') : [];
  const userId = parts[3] === branchTag() ? parts[1] : undefined;
  const user = getDb().users.find((u) => u.id === userId);
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Not signed in');
  return user;
}

export function requirePatient(): { user: MockUser; patientId: string } {
  const user = currentUser();
  if (user.role !== 'PATIENT' || !user.patientId) throw new ApiError(403, 'FORBIDDEN', 'Patients only');
  return { user, patientId: user.patientId };
}

export function now(): { date: string; time: string } {
  const n = mockConfig.now();
  return { date: todayColombo(n), time: nowTimeColombo(n) };
}
