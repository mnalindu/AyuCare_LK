import { BillSchema, BillSummarySchema, paginatedSchema } from '@/types';

import { apiFetch } from './client';
import type { BillsApi } from './contract';
import { pageQuery, seg } from './paging';

const BillPage = paginatedSchema(BillSummarySchema);

/** Real adapter: API_CONTRACT.md section 7. */
export const realBillsApi: BillsApi = {
  listBills: (status, page) => apiFetch('/me/bills', { query: { status, ...pageQuery(page) }, schema: BillPage }),
  getBill: (id) => apiFetch(`/me/bills/${seg(id)}`, { schema: BillSchema }),
};
