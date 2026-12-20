import { z } from 'zod';

import { CentsSchema, TimestampSchema } from './common';

export const BillStatusSchema = z.enum(['UNPAID', 'PART_PAID', 'PAID', 'VOID']);
export type BillStatus = z.infer<typeof BillStatusSchema>;

export const BillLineSchema = z.object({
  id: z.string(),
  description: z.string(),
  quantity: z.number(),
  unitPriceCents: CentsSchema,
  totalCents: CentsSchema,
});
export type BillLine = z.infer<typeof BillLineSchema>;

export const PaymentSchema = z.object({
  id: z.string(),
  method: z.enum(['CASH', 'CARD', 'BANK', 'OTHER']),
  amountCents: CentsSchema,
  paidAt: TimestampSchema,
});
export type Payment = z.infer<typeof PaymentSchema>;

/** All sums come from the server and are shown as they are. */
export const BillSchema = z.object({
  id: z.string(),
  number: z.string(),
  kind: z.enum(['CONSULTATION', 'PHARMACY', 'OTHER']),
  issuedAt: TimestampSchema,
  status: BillStatusSchema,
  patient: z.object({ fullName: z.string(), patientNumber: z.string() }),
  branch: z.object({ name: z.string(), address: z.string().nullable(), phone: z.string().nullable() }),
  lines: z.array(BillLineSchema),
  subtotalCents: CentsSchema,
  discountCents: CentsSchema,
  totalCents: CentsSchema,
  paidCents: CentsSchema,
  balanceCents: CentsSchema,
  payments: z.array(PaymentSchema),
  appointmentId: z.string().nullable(),
  pharmacyOrderId: z.string().nullable(),
});
export type Bill = z.infer<typeof BillSchema>;

/** A bill in the list: without its lines. */
export const BillSummarySchema = BillSchema.omit({ lines: true });
export type BillSummary = z.infer<typeof BillSummarySchema>;
