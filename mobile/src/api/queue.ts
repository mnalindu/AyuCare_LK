import { PatientQueueSchema } from '@/types';

import { apiFetch } from './client';
import type { QueueApi } from './contract';

/** Real backend adapter — queue endpoints. */
export const realQueueApi: QueueApi = {
  async getMyQueue() {
    const res = await apiFetch('/me/queue', { schema: PatientQueueSchema.nullable().optional() });
    return res ?? null;
  },

};
