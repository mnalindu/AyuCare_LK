import { z } from 'zod';

import {
  AccessLogEntrySchema,
  ConsentSchema,
  DeviceSessionSchema,
  paginatedSchema,
  PatientRequestSchema,
  ReauthResultSchema,
} from '@/types';

import { apiFetch } from './client';
import type { PrivacyApi } from './contract';
import { pageQuery, seg } from './paging';

const Sessions = z.array(DeviceSessionSchema);
const AccessLogPage = paginatedSchema(AccessLogEntrySchema);
const RequestPage = paginatedSchema(PatientRequestSchema);

/** Real adapter: API_CONTRACT.md section 8, consent, devices, access log and requests. */
export const realPrivacyApi: PrivacyApi = {
  getConsent: () => apiFetch('/me/consent', { schema: ConsentSchema }),
  giveConsent: (version) => apiFetch('/me/consent', { method: 'POST', body: { version }, schema: ConsentSchema }),
  async withdrawConsent() {
    await apiFetch('/me/consent', { method: 'DELETE' });
  },
  listSessions: () => apiFetch('/me/sessions', { schema: Sessions }),
  async endSession(id) {
    await apiFetch(`/me/sessions/${seg(id)}`, { method: 'DELETE' });
  },
  async endOtherSessions() {
    await apiFetch('/me/sessions/revoke-others', { method: 'POST' });
  },
  listAccessLog: (page) => apiFetch('/me/access-log', { query: pageQuery(page), schema: AccessLogPage }),
  listRequests: (page) => apiFetch('/me/requests', { query: pageQuery(page), schema: RequestPage }),
  createRequest: (input, idempotencyKey, reauthToken) =>
    apiFetch('/me/requests', { method: 'POST', body: input, idempotencyKey, reauthToken, schema: PatientRequestSchema }),
  reauth: (password) => apiFetch('/auth/patient/reauth', { method: 'POST', body: { password }, schema: ReauthResultSchema }),
};
