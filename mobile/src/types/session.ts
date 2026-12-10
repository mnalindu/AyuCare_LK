import { z } from 'zod';

export const MOBILE_ROLES = ['PATIENT', 'DOCTOR'] as const;
export type MobileRole = (typeof MOBILE_ROLES)[number];

export function isMobileRole(role: string): role is MobileRole {
  return (MOBILE_ROLES as readonly string[]).includes(role);
}

export const SessionUserSchema = z.object({
  id: z.string(),
  role: z.string(),
  fullName: z.string(),
});
export type SessionUser = z.infer<typeof SessionUserSchema>;

export type AuthTokens = {
  accessToken: string;
  refreshToken: string | null;
};

export type LoginResult = AuthTokens & { user: SessionUser };

export type LoginInput = { email: string; password: string };
