import { ReadingInputSchema, type ReadingInput } from '@/types';

import type { FamilyApi, NotificationsApi, PrivacyApi, TrackerApi } from '../../contract';
import { ApiError } from '../../errors';
import { badRequest, mockConfig, requirePatient } from '../core';

import { CONSENT_VERSION, demoConsent } from './db';
import { createOnce, forPatient, mine, newestFirst, nowIso, oneOf, paged, randomCode, removeOwned } from './shared';

export const mockNotifications: NotificationsApi = {
  list: (page) =>
    forPatient((db, me) =>
      paged(
        newestFirst(mine(db.notifications, me), (n) => n.createdAt),
        page,
      ),
    ),
  unreadCount: () => forPatient((db, me) => ({ count: mine(db.notifications, me).filter((n) => n.readAt === null).length })),
  markRead: (id) =>
    forPatient((db, me) => {
      oneOf(db.notifications, me, id).readAt ??= nowIso();
    }),
  markAllRead: () =>
    forPatient((db, me) => {
      for (const n of mine(db.notifications, me)) n.readAt ??= nowIso();
    }),
  // The demo server sends no push messages.
  registerPush: () => forPatient(() => undefined, 'push'),
  removePush: () => forPatient(() => undefined),
};

export const mockFamily: FamilyApi = {
  listLinks: () => forPatient((db, me) => mine(db.family, me), 'family'),
  // Staff compare the number and date of birth; the answer here never tells if they exist.
  requestLink: (input, idempotencyKey) =>
    forPatient(
      (db, me) =>
        createOnce(db, db.family, me, 'family', idempotencyKey, () => ({
          id: db.nextId('fam'),
          patientId: null,
          fullName: null,
          relationship: input.relationship,
          status: 'PENDING',
          expiresAt: null,
        })),
      'family',
    ),
  removeLink: (id) => forPatient((db, me) => removeOwned(db.family, me, id), 'family'),
};

const REAUTH_SECONDS = 300;

export const mockPrivacy: PrivacyApi = {
  getConsent: () => forPatient((db, me) => db.consents.get(me) ?? demoConsent()),
  giveConsent: (version) =>
    forPatient((db, me) => {
      if (version !== CONSENT_VERSION) badRequest('Please read the newest version first.');
      const consent = { requiredVersion: CONSENT_VERSION, acceptedVersion: version, acceptedAt: nowIso() };
      db.consents.set(me, consent);
      return consent;
    }),
  withdrawConsent: () =>
    forPatient((db, me) => {
      db.consents.set(me, { requiredVersion: CONSENT_VERSION, acceptedVersion: null, acceptedAt: null });
    }),
  listSessions: () => forPatient((db, me) => mine(db.sessions, me)),
  endSession: (id) => forPatient((db, me) => removeOwned(db.sessions, me, id)),
  endOtherSessions: () =>
    forPatient((db, me) => {
      db.sessions = db.sessions.filter((s) => s.patientId !== me || s.data.current);
    }),
  listAccessLog: (page) =>
    forPatient((db, me) =>
      paged(
        newestFirst(mine(db.accessLog, me), (l) => l.at),
        page,
      ),
    ),
  listRequests: (page) =>
    forPatient((db, me) =>
      paged(
        newestFirst(mine(db.requests, me), (r) => r.createdAt),
        page,
      ),
    ),
  createRequest: (input, idempotencyKey, reauthToken) =>
    forPatient((db, me) => {
      if (input.type !== 'CORRECTION') {
        const until = db.reauth.get(`${me}:${reauthToken ?? ''}`) ?? 0;
        if (until <= mockConfig.now().getTime()) throw new ApiError(403, 'FORBIDDEN', 'Enter your password again.', 'REAUTH_REQUIRED');
      }
      const message = input.type === 'CORRECTION' ? input.message.trim() : null;
      if (message === '') badRequest('Write what should be corrected.');
      return createOnce(db, db.requests, me, 'request', idempotencyKey, () => ({
        id: db.nextId('req'),
        type: input.type,
        status: 'PENDING',
        message,
        createdAt: nowIso(),
        decidedAt: null,
      }));
    }),
  reauth: (password) =>
    forPatient((db, me) => {
      const { user } = requirePatient();
      if (!password || (user.password !== null && user.password !== password)) {
        throw new ApiError(400, 'BAD_REQUEST', 'Current password is incorrect.', 'WRONG_PASSWORD');
      }
      const reauthToken = `demo-${randomCode(24)}`;
      db.reauth.set(`${me}:${reauthToken}`, mockConfig.now().getTime() + REAUTH_SECONDS * 1000);
      return { reauthToken, expiresIn: REAUTH_SECONDS };
    }),
};

function checkedReading(input: ReadingInput): ReadingInput {
  const parsed = ReadingInputSchema.safeParse(input);
  return parsed.success ? parsed.data : badRequest('Check the value and the unit.');
}

export const mockTracker: TrackerApi = {
  listReadings: (type, page) =>
    forPatient((db, me) => {
      const readings = mine(db.readings, me).filter((r) => type === null || r.type === type);
      return paged(
        newestFirst(readings, (r) => r.takenAt),
        page,
      );
    }),
  addReading: (input, idempotencyKey) =>
    forPatient((db, me) => {
      const checked = checkedReading(input);
      return createOnce(db, db.readings, me, 'reading', idempotencyKey, () => ({ id: db.nextId('read'), ...checked }));
    }),
  updateReading: (id, input) => forPatient((db, me) => Object.assign(oneOf(db.readings, me, id), checkedReading(input))),
  deleteReading: (id) => forPatient((db, me) => removeOwned(db.readings, me, id)),
};
