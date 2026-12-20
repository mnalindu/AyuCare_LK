import { paginatedSchema, PharmacyOrderSchema } from '@/types';

import { apiFetch } from './client';
import type { PharmacyApi } from './contract';
import { pageQuery, seg } from './paging';

const OrderPage = paginatedSchema(PharmacyOrderSchema);

/** Real adapter: API_CONTRACT.md section 6. */
export const realPharmacyApi: PharmacyApi = {
  listOrders: (page) => apiFetch('/me/pharmacy/orders', { query: pageQuery(page), schema: OrderPage }),
  getOrder: (id) => apiFetch(`/me/pharmacy/orders/${seg(id)}`, { schema: PharmacyOrderSchema }),
  createOrder: (input, idempotencyKey) =>
    apiFetch('/me/pharmacy/orders', { method: 'POST', body: input, idempotencyKey, schema: PharmacyOrderSchema }),
  cancelOrder: (id, reason) =>
    apiFetch(`/me/pharmacy/orders/${seg(id)}/cancel`, { method: 'POST', body: reason ? { reason } : {}, schema: PharmacyOrderSchema }),
};
