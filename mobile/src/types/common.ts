import { z } from 'zod';

/** Date `YYYY-MM-DD` (Asia/Colombo calendar day). */
export const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Time `HH:mm` 24h. */
export const TimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export function paginatedSchema<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  });
}

export type Paginated<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export const ApiErrorCodeSchema = z.enum([
  'NETWORK',
  'TIMEOUT',
  'BAD_REQUEST',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'VALIDATION',
  'RATE_LIMITED',
  'SERVER',
  'INVALID_RESPONSE',
  /** No hospital branch selected yet (the app cannot know which system to call). */
  'NO_BRANCH',
  /** Stopped because the patient signed out or switched hospital. */
  'CANCELLED',
  /** A non-https backend URL in a release build. */
  'INSECURE_URL',
  'UNKNOWN',
]);
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;
