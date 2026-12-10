import { isApiError } from '@/api';
import { errorMessage } from '@/api/errors';
import { t } from '@/i18n';
import { WrongRoleError } from '@/session/session';

export function signInErrorMessage(error: unknown): string {
  if (error instanceof WrongRoleError) return error.message;
  if (isApiError(error) && (error.code === 'UNAUTHORIZED' || error.code === 'BAD_REQUEST')) return t('auth.invalid');
  return errorMessage(error);
}

/** Generic failure: never reveal which field did not match. */
export function claimErrorMessage(error: unknown): string {
  if (
    isApiError(error) &&
    (error.code === 'BAD_REQUEST' || error.code === 'NOT_FOUND' || error.code === 'VALIDATION' || error.code === 'CONFLICT')
  ) {
    return t('register.failed');
  }
  return errorMessage(error);
}
