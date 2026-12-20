import { z } from 'zod';

import { TimestampSchema } from './common';

/** The only pages a notification may open. Anything else is ignored. */
export const NOTIFICATION_SCREENS = ['appointment', 'queue', 'prescription', 'pharmacyOrder', 'lab', 'bill', 'family', 'requests'] as const;
export type NotificationScreen = (typeof NOTIFICATION_SCREENS)[number];

/** `type` and `target.screen` are plain text, so that a newer server cannot break the list of an older app. */
export const PatientNotificationSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  body: z.string(),
  target: z.object({ screen: z.string(), id: z.string().nullable() }).nullable(),
  createdAt: TimestampSchema,
  readAt: TimestampSchema.nullable(),
});
export type PatientNotification = z.infer<typeof PatientNotificationSchema>;

export const UnreadCountSchema = z.object({ count: z.number().int().min(0) });
export type UnreadCount = z.infer<typeof UnreadCountSchema>;

export type PushDeviceInput = { expoPushToken: string; platform: 'android' | 'ios' };
