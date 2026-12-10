import { z } from 'zod';

import { PublicDoctorSchema } from '@/types';

import { apiFetch } from './client';
import type { PublicApi } from './contract';

/** Real adapter: public, no-PII endpoints of the selected branch's system (no token sent). */
export const realPublicApi: PublicApi = {
  listDoctors: (branch) =>
    apiFetch('/public/doctors', { auth: false, baseUrl: branch.apiBaseUrl, schema: z.array(PublicDoctorSchema) }),
};
