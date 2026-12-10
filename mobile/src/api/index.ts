import { assertSafeConfig, USE_MOCK } from '@/config';

import { realAuthApi } from './auth';
import type { Api } from './contract';
import { realDoctorApi } from './doctor';
import { mockApi } from './mock';
import { realPatientApi } from './patient';
import { realPublicApi } from './public';
import { realQueueApi } from './queue';

// Mock data must never ship: crash early in a production build with mock mode on.
assertSafeConfig(__DEV__);

const realApi: Api = { auth: realAuthApi, patient: realPatientApi, doctor: realDoctorApi, queue: realQueueApi, public: realPublicApi };

/** The only switch between demo data and the real backend. Screens never know which one is active. */
export const api: Api = USE_MOCK ? mockApi : realApi;

export const isMockMode = USE_MOCK;

export type { Api, AppointmentScope, PublicApi } from './contract';
export { ApiError, errorMessage, isApiError } from './errors';
