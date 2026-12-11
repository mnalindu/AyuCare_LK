/// <reference types="node" />
import * as fs from 'fs';
import * as path from 'path';

import {
  APP_ROUTES,
  KNOWLEDGE_AUDIENCES,
  isDynamicRoute,
  knowledgeBase,
  knowledgeByArea,
} from '@/features/assistant/knowledge';

const APP_DIR = path.join(__dirname, '..', '..', 'src', 'app');

function listRouteFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listRouteFiles(full);
    return /\.(tsx?|jsx?)$/.test(entry.name) ? [full] : [];
  });
}

/** Expo Router file -> URL: drop (groups), `index` = folder; skip `_layout`, `_` private files and `+` special files. */
function toRoute(file: string): string | null {
  const segments = path.relative(APP_DIR, file).split(path.sep);
  const last = segments.pop() ?? '';
  const name = last.replace(/\.(tsx?|jsx?)$/, '');
  if (name.startsWith('_') || name.startsWith('+')) return null;
  const parts = segments.filter((s) => !/^\(.*\)$/.test(s));
  if (name !== 'index') parts.push(name);
  return `/${parts.join('/')}`;
}

function realRoutes(): string[] {
  const routes = listRouteFiles(APP_DIR)
    .map(toRoute)
    .filter((r): r is string => r !== null);
  return [...new Set(routes)].sort();
}

describe('assistant knowledge base', () => {
  it('APP_ROUTES matches the real Expo Router route files', () => {
    expect([...APP_ROUTES].sort()).toEqual(realRoutes());
  });

  it('every action route exists and is a static route', () => {
    const real = new Set(realRoutes());
    for (const entry of knowledgeBase) {
      for (const action of entry.actions ?? []) {
        expect({ id: entry.id, route: action.route, exists: real.has(action.route) }).toEqual({
          id: entry.id,
          route: action.route,
          exists: true,
        });
        expect(isDynamicRoute(action.route)).toBe(false);
        expect(action.label.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('has unique ids', () => {
    const ids = knowledgeBase.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every related id exists and is not the entry itself', () => {
    const ids = new Set(knowledgeBase.map((e) => e.id));
    for (const entry of knowledgeBase) {
      for (const rel of entry.related ?? []) {
        expect({ id: entry.id, rel, exists: ids.has(rel) && rel !== entry.id }).toEqual({ id: entry.id, rel, exists: true });
      }
    }
  });

  it('every entry has at least 3 and at most 6 examples', () => {
    for (const entry of knowledgeBase) {
      expect({ id: entry.id, ok: entry.examples.length >= 3 && entry.examples.length <= 6 }).toEqual({ id: entry.id, ok: true });
    }
  });

  it('every entry has a title, keywords, synonyms and an answer', () => {
    for (const entry of knowledgeBase) {
      expect(entry.title.trim()).not.toBe('');
      expect(entry.answer.trim()).not.toBe('');
      expect(entry.keywords.length).toBeGreaterThan(0);
      expect(entry.synonyms.length).toBeGreaterThan(0);
      for (const word of [...entry.keywords, ...entry.synonyms, ...entry.examples]) {
        expect(word.trim()).not.toBe('');
      }
    }
  });

  it('uses only valid audiences', () => {
    for (const entry of knowledgeBase) {
      expect(KNOWLEDGE_AUDIENCES).toContain(entry.audience);
    }
  });

  it('marks role-specific areas with the right audience', () => {
    for (const entry of knowledgeByArea.patient) expect(entry.audience).toBe('patient');
    for (const entry of knowledgeByArea.doctor) expect(entry.audience).toBe('doctor');
    for (const entry of knowledgeByArea.boundaries) expect(entry.audience).toBe('everyone');
  });

  it('patient and doctor answers only link to their own screens', () => {
    for (const entry of knowledgeBase) {
      for (const action of entry.actions ?? []) {
        if (entry.audience === 'patient') expect(action.route.startsWith('/doctor')).toBe(false);
        if (entry.audience === 'doctor') expect(action.route.startsWith('/doctor')).toBe(true);
      }
    }
  });

  it('covers the required topics', () => {
    const ids = new Set(knowledgeBase.map((e) => e.id));
    const required = [
      'what-is-ayucare',
      'choose-hospital',
      'switch-hospital',
      'sign-in',
      'create-account',
      'forgot-password',
      'book-appointment',
      'slot-taken',
      'view-appointments',
      'reschedule-appointment',
      'cancel-appointment',
      'appointment-statuses',
      'queue-number',
      'queue-statuses',
      'wait-estimate',
      'when-called',
      'check-in',
      'edit-profile',
      'change-password',
      'sign-out',
      'doctor-today',
      'doctor-appointments',
      'doctor-call-next',
      'doctor-consultation-actions',
      'doctor-queue-conflict',
      'doctor-schedule',
      'doctor-profile',
      'theme',
      'search',
      'offline',
      'image-credits',
      'privacy-notice',
      'app-version',
      'rename-assistant',
      'clear-chat',
      'medical-questions',
      'billing',
      'pharmacy',
      'lab-reports',
    ];
    for (const id of required) expect(ids.has(id)).toBe(true);
  });
});
