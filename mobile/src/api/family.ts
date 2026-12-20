import { z } from 'zod';

import { FamilyLinkSchema } from '@/types';

import { apiFetch } from './client';
import type { FamilyApi } from './contract';
import { seg } from './paging';

const FamilyLinks = z.array(FamilyLinkSchema);

/** Real adapter: API_CONTRACT.md section 8, people I care for. */
export const realFamilyApi: FamilyApi = {
  listLinks: () => apiFetch('/me/family', { schema: FamilyLinks }),
  requestLink: (input, idempotencyKey) =>
    apiFetch('/me/family', { method: 'POST', body: input, idempotencyKey, schema: FamilyLinkSchema }),
  async removeLink(id) {
    await apiFetch(`/me/family/${seg(id)}`, { method: 'DELETE' });
  },
};
