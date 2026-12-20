import { paginatedSchema, PatientNotificationSchema, UnreadCountSchema } from '@/types';

import { apiFetch } from './client';
import type { NotificationsApi } from './contract';
import { pageQuery, seg } from './paging';

const NotificationPage = paginatedSchema(PatientNotificationSchema);

/** Real adapter: API_CONTRACT.md section 8, notifications and this phone's push address. */
export const realNotificationsApi: NotificationsApi = {
  list: (page) => apiFetch('/me/notifications', { query: pageQuery(page), schema: NotificationPage }),
  unreadCount: () => apiFetch('/me/notifications/unread-count', { schema: UnreadCountSchema }),
  async markRead(id) {
    await apiFetch(`/me/notifications/${seg(id)}/read`, { method: 'POST' });
  },
  async markAllRead() {
    await apiFetch('/me/notifications/read-all', { method: 'POST' });
  },
  async registerPush(input) {
    await apiFetch('/me/devices/push', { method: 'PUT', body: input });
  },
  async removePush() {
    await apiFetch('/me/devices/push', { method: 'DELETE' });
  },
};
