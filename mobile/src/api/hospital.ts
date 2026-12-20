import { BranchInfoSchema, DoctorTodaySchema, VisitPassSchema } from '@/types';

import { apiFetch } from './client';
import type { HospitalApi } from './contract';
import { seg } from './paging';

/** Real adapter: API_CONTRACT.md sections 3 and 4. The public part is asked for without the token. */
export const realHospitalApi: HospitalApi = {
  getBranchInfo: (branch) => apiFetch('/public/branch', { auth: false, branch, schema: BranchInfoSchema }),
  getDoctorToday: (branch, doctorId) =>
    apiFetch(`/public/doctors/${seg(doctorId)}/today`, { auth: false, branch, schema: DoctorTodaySchema }),
  getVisitPass: (id) => apiFetch(`/me/appointments/${seg(id)}/pass`, { schema: VisitPassSchema }),
  async sendFeedback(id, input) {
    await apiFetch(`/me/appointments/${seg(id)}/feedback`, { method: 'POST', body: input });
  },
};
