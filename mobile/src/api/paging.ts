import type { PageQuery } from '@/types';

/** List defaults of API_CONTRACT.md. */
export function pageQuery({ page = 1, limit = 20 }: PageQuery = {}): { page: number; limit: number } {
  return { page, limit };
}

/** One path segment from an id. */
export const seg = encodeURIComponent;
