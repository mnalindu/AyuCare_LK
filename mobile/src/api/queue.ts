import { DoctorQueueSchema, PatientQueueSchema } from '@/types';

import { apiFetch } from './client';
import type { QueueApi } from './contract';

/** Real backend adapter — queue endpoints. */
export const realQueueApi: QueueApi = {
  async getMyQueue() {
    const res = await apiFetch('/me/queue', { schema: PatientQueueSchema.nullable().optional() });
    return res ?? null;
  },

  getDoctorQueue: () => apiFetch('/doctor/queue', { schema: DoctorQueueSchema }),

  callNext: () => apiFetch('/doctor/queue/call-next', { method: 'POST', schema: DoctorQueueSchema }),

  updateQueueEntry: (entryId, action) =>
    apiFetch(`/doctor/queue/${encodeURIComponent(entryId)}/status`, {
      method: 'PATCH',
      body: { action },
      schema: DoctorQueueSchema,
    }),
};
