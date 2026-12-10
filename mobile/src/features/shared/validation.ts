import { z } from 'zod';

import { t } from '@/i18n';
import { isValidIsoDate, todayColombo } from '@/lib/datetime';
import { isValidSriLankanMobile } from '@/lib/format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emailField = z
  .string()
  .trim()
  .min(1, t('validation.required'))
  .regex(EMAIL_RE, t('validation.email'));

export const newPasswordField = z
  .string()
  .min(10, t('validation.passwordMin'))
  .regex(/\d/, t('validation.passwordNumber'));

export const phoneField = z
  .string()
  .trim()
  .min(1, t('validation.required'))
  .refine(isValidSriLankanMobile, t('validation.phone'));

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, t('validation.required')),
});
export type SignInValues = z.infer<typeof signInSchema>;

export const claimVerifySchema = z.object({
  patientNumber: z.string().trim().min(3, t('validation.patientNumber')),
  dateOfBirth: z
    .string()
    .trim()
    .refine((v) => isValidIsoDate(v) && v <= todayColombo(), t('validation.date')),
  phone: phoneField,
});
export type ClaimVerifyValues = z.infer<typeof claimVerifySchema>;

export const claimAccountSchema = z
  .object({
    email: emailField,
    password: newPasswordField,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: t('validation.passwordMatch'),
    path: ['confirmPassword'],
  });
export type ClaimAccountValues = z.infer<typeof claimAccountSchema>;

export const forgotSchema = z.object({ email: emailField });
export type ForgotValues = z.infer<typeof forgotSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, t('validation.required')),
    newPassword: newPasswordField,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: t('validation.passwordMatch'),
    path: ['confirmPassword'],
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export const profileSchema = z.object({
  phone: phoneField,
  email: z.union([z.literal(''), emailField]),
  address: z.string().trim().max(200, t('validation.maxLength', { max: 200 })),
});
export type ProfileValues = z.infer<typeof profileSchema>;

export const REASON_MAX = 200;
export const reasonSchema = z.string().trim().max(REASON_MAX, t('validation.maxLength', { max: REASON_MAX }));
