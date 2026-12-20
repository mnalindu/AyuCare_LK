import { HealthReadingSchema, paginatedSchema } from '@/types';

import { apiFetch } from './client';
import type { TrackerApi } from './contract';
import { pageQuery, seg } from './paging';

const ReadingPage = paginatedSchema(HealthReadingSchema);

/** Real adapter: API_CONTRACT.md section 8, values the patient writes down. */
export const realTrackerApi: TrackerApi = {
  listReadings: (type, page) => apiFetch('/me/readings', { query: { type, ...pageQuery(page) }, schema: ReadingPage }),
  addReading: (input, idempotencyKey) =>
    apiFetch('/me/readings', { method: 'POST', body: input, idempotencyKey, schema: HealthReadingSchema }),
  updateReading: (id, input) => apiFetch(`/me/readings/${seg(id)}`, { method: 'PATCH', body: input, schema: HealthReadingSchema }),
  async deleteReading(id) {
    await apiFetch(`/me/readings/${seg(id)}`, { method: 'DELETE' });
  },
};
