import { z } from 'zod';

import type { MobileRole } from '@/types';

import { apiFetch } from './client';
import type { AuthApi } from './contract';
import { ApiError } from './errors';

/**
 * Real backend adapter for auth.
 * Today the backend has `POST /auth/login` for staff (no refresh token, user has no fullName).
 * Patients use `POST /auth/mobile/login` once BACKEND_REQUIREMENTS §2 exists.
 */
const LoginResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string().nullable().optional(),
  user: z.object({
    id: z.string(),
    role: z.string(),
    fullName: z.string().optional(),
    email: z.string().optional(),
  }),
});

const TokensSchema = z.object({ accessToken: z.string(), refreshToken: z.string().nullable().optional() });

const MeSchema = z.object({
  id: z.string(),
  role: z.string(),
  fullName: z.string().optional(),
  email: z.string().optional(),
});

function displayName(user: { fullName?: string; email?: string }): string {
  return user.fullName ?? user.email?.split('@')[0] ?? '';
}

export const realAuthApi: AuthApi = {
  async login(mode: MobileRole, input) {
    const path = mode === 'PATIENT' ? '/auth/mobile/login' : '/auth/login';
    const res = await apiFetch(path, { method: 'POST', body: input, auth: false, schema: LoginResponseSchema });
    return {
      accessToken: res.accessToken,
      refreshToken: res.refreshToken ?? null,
      user: { id: res.user.id, role: res.user.role, fullName: displayName(res.user) },
    };
  },

  async demoLogin() {
    throw new ApiError(400, 'BAD_REQUEST', 'Demo sign-in is only available in demo mode.');
  },

  async refresh(refreshToken) {
    const res = await apiFetch('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
      schema: TokensSchema,
    });
    return { accessToken: res.accessToken, refreshToken: res.refreshToken ?? refreshToken };
  },

  async logout(refreshToken) {
    await apiFetch('/auth/logout', { method: 'POST', body: refreshToken ? { refreshToken } : undefined });
  },

  async me() {
    const res = await apiFetch('/auth/me', { schema: MeSchema });
    return { id: res.id, role: res.role, fullName: displayName(res) };
  },

  async claimVerify(input) {
    await apiFetch('/auth/patient/claim/verify', { method: 'POST', body: input, auth: false });
  },

  async claimAccount(input) {
    await apiFetch('/auth/patient/claim', { method: 'POST', body: input, auth: false });
  },

  async forgotPassword(email) {
    await apiFetch('/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
  },

  async changePassword(currentPassword, newPassword) {
    await apiFetch('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } });
  },
};
