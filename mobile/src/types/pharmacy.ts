import { z } from 'zod';

import { CentsSchema, TimestampSchema } from './common';

export const PharmacyOrderStatusSchema = z.enum(['SUBMITTED', 'ACCEPTED', 'READY', 'COLLECTED', 'REJECTED', 'CANCELLED']);
export type PharmacyOrderStatus = z.infer<typeof PharmacyOrderStatusSchema>;

/** Prices and `available` are `null` until the pharmacist has decided. The app never works out a price. */
export const PharmacyOrderItemSchema = z.object({
  id: z.string(),
  medicineName: z.string(),
  strength: z.string().nullable(),
  quantity: z.number().nullable(),
  available: z.boolean().nullable(),
  unitPriceCents: CentsSchema.nullable(),
  lineTotalCents: CentsSchema.nullable(),
  pharmacistNote: z.string().nullable(),
});
export type PharmacyOrderItem = z.infer<typeof PharmacyOrderItemSchema>;

export const PharmacyOrderSchema = z.object({
  id: z.string(),
  number: z.string(),
  kind: z.enum(['NEW', 'REFILL']),
  prescriptionId: z.string(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
  note: z.string().nullable(),
  status: PharmacyOrderStatusSchema,
  statusReason: z.string().nullable(),
  canCancel: z.boolean(),
  billId: z.string().nullable(),
  totalCents: CentsSchema.nullable(),
  items: z.array(PharmacyOrderItemSchema),
  history: z.array(z.object({ status: PharmacyOrderStatusSchema, at: TimestampSchema })),
});
export type PharmacyOrder = z.infer<typeof PharmacyOrderSchema>;

export type CreatePharmacyOrderInput = { prescriptionId: string; kind: PharmacyOrder['kind']; note?: string };
