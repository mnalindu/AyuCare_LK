import {
  HealthSummarySchema,
  LabReportSchema,
  LabTrendSchema,
  paginatedSchema,
  PrescriptionSchema,
  VisitDetailSchema,
  VisitSummarySchema,
} from '@/types';

import { apiFetch } from './client';
import type { RecordsApi } from './contract';
import { pageQuery, seg } from './paging';

const VisitPage = paginatedSchema(VisitSummarySchema);
const PrescriptionPage = paginatedSchema(PrescriptionSchema);
const LabPage = paginatedSchema(LabReportSchema);

/** Real adapter: API_CONTRACT.md section 5. */
export const realRecordsApi: RecordsApi = {
  listVisits: (page) => apiFetch('/me/visits', { query: pageQuery(page), schema: VisitPage }),
  getVisit: (id) => apiFetch(`/me/visits/${seg(id)}`, { schema: VisitDetailSchema }),
  getHealthSummary: () => apiFetch('/me/health-summary', { schema: HealthSummarySchema }),
  listPrescriptions: (page) => apiFetch('/me/prescriptions', { query: pageQuery(page), schema: PrescriptionPage }),
  getPrescription: (id) => apiFetch(`/me/prescriptions/${seg(id)}`, { schema: PrescriptionSchema }),
  listLabReports: (page) => apiFetch('/me/labs', { query: pageQuery(page), schema: LabPage }),
  getLabReport: (id) => apiFetch(`/me/labs/${seg(id)}`, { schema: LabReportSchema }),
  getLabTrend: (testCode, unit) => apiFetch('/me/labs/trend', { query: { testCode, unit }, schema: LabTrendSchema }),
};
