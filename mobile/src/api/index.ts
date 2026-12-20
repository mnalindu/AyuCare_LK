import { assertSafeConfig, USE_MOCK } from '@/config';

import { realAuthApi } from './auth';
import { realBillsApi } from './bills';
import type { Api } from './contract';
import { realFamilyApi } from './family';
import { realHospitalApi } from './hospital';
import { mockApi } from './mock';
import { realNotificationsApi } from './notifications';
import { realPatientApi } from './patient';
import { realPharmacyApi } from './pharmacy';
import { realPrivacyApi } from './privacy';
import { realPublicApi } from './public';
import { realQueueApi } from './queue';
import { realRecordsApi } from './records';
import { realTrackerApi } from './tracker';

// Mock data must never ship: crash early in a production build with mock mode on.
assertSafeConfig(__DEV__);

const realApi: Api = {
  auth: realAuthApi,
  patient: realPatientApi,
  queue: realQueueApi,
  public: realPublicApi,
  hospital: realHospitalApi,
  records: realRecordsApi,
  pharmacy: realPharmacyApi,
  bills: realBillsApi,
  notifications: realNotificationsApi,
  family: realFamilyApi,
  privacy: realPrivacyApi,
  tracker: realTrackerApi,
};

/** The only switch between demo data and the real backend. Screens never know which one is active. */
export const api: Api = USE_MOCK ? mockApi : realApi;

export const isMockMode = USE_MOCK;

export type { Api, AppointmentScope, PublicApi } from './contract';
export { ApiError, errorMessage, isApiError } from './errors';
