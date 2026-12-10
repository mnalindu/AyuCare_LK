import { t } from '@/i18n';
import type { ApiErrorCode } from '@/types';

/** Error shape every API function throws. Never contains tokens or request bodies. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  /** Machine sub-code from the backend, e.g. SLOT_TAKEN. */
  readonly reason: string | null;

  constructor(status: number, code: ApiErrorCode, message: string, reason: string | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.reason = reason;
  }
}

/** Typed error for a request made before a hospital branch is chosen. */
export class NoBranchSelectedError extends ApiError {
  constructor() {
    super(0, 'NO_BRANCH', 'No hospital branch selected');
    this.name = 'NoBranchSelectedError';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function codeForStatus(status: number): ApiErrorCode {
  if (status === 400) return 'BAD_REQUEST';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 422) return 'VALIDATION';
  if (status === 429) return 'RATE_LIMITED';
  if (status >= 500) return 'SERVER';
  return 'UNKNOWN';
}

/**
 * Message safe to show the user. Backend messages are shown for 400/409/422 because they describe
 * business rules ("You already have an appointment…"); other codes use our own copy.
 */
export function errorMessage(error: unknown): string {
  if (!isApiError(error)) return t('error.generic');
  switch (error.code) {
    case 'NETWORK':
      return t('error.network');
    case 'TIMEOUT':
      return t('error.timeout');
    case 'UNAUTHORIZED':
      return t('error.unauthorized');
    case 'FORBIDDEN':
      return t('error.forbidden');
    case 'NOT_FOUND':
      return t('error.notFound');
    case 'NO_BRANCH':
      return t('error.noBranch');
    case 'INSECURE_URL':
      return t('error.insecureUrl');
    case 'SERVER':
    case 'INVALID_RESPONSE':
      return t('error.server');
    case 'BAD_REQUEST':
    case 'VALIDATION':
    case 'CONFLICT':
    case 'RATE_LIMITED':
      return error.message || t('error.generic');
    default:
      return t('error.generic');
  }
}

/** Whether a failed request is worth retrying automatically. */
export function isRetryable(error: unknown): boolean {
  if (!isApiError(error)) return false;
  return error.code === 'NETWORK' || error.code === 'TIMEOUT' || error.code === 'SERVER';
}
