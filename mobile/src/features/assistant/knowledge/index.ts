import { appEntries } from './app';
import { boundaryEntries } from './boundaries';
import { doctorEntries } from './doctor';
import { gettingStartedEntries } from './gettingStarted';
import { patientEntries } from './patient';
import type { KnowledgeEntry } from './types';

export type { KnowledgeAudience, KnowledgeEntry } from './types';
export { KNOWLEDGE_AUDIENCES } from './types';
export { APP_ROUTES, isDynamicRoute, type AppRoute } from './routes';

/** Entries grouped by area (used by tests and topic chips). */
export const knowledgeByArea = {
  gettingStarted: gettingStartedEntries,
  patient: patientEntries,
  doctor: doctorEntries,
  app: appEntries,
  boundaries: boundaryEntries,
} as const;

/** The full curated help knowledge base, written from the real app. */
export const knowledgeBase: readonly KnowledgeEntry[] = [
  ...gettingStartedEntries,
  ...patientEntries,
  ...doctorEntries,
  ...appEntries,
  ...boundaryEntries,
];

export function findKnowledgeEntry(id: string): KnowledgeEntry | undefined {
  return knowledgeBase.find((e) => e.id === id);
}
