import type { BranchFeature, PageQuery, Paginated } from '@/types';

import { pageQuery } from '../../paging';
import { clone, mockConfig, notFound, requirePatient, simulate } from '../core';

import type { MockV3Db, Owned } from './db';
import { currentV3Db } from './events';
import { requireFeature } from './features';

export const nowIso = () => mockConfig.now().toISOString();

/** Answers like the server: wait, check who asks and what the branch offers, then give a copy. */
export async function forPatient<T>(work: (db: MockV3Db, patientId: string) => T, feature?: BranchFeature): Promise<T> {
  await simulate();
  const { patientId } = requirePatient();
  if (feature) requireFeature(feature);
  const result = work(currentV3Db(patientId), patientId);
  return result === undefined ? result : clone(result);
}

/** Only the rows of this patient. */
export const mine = <T>(rows: readonly Owned<T>[], patientId: string): T[] =>
  rows.filter((r) => r.patientId === patientId).map((r) => r.data);

/** The id of another patient is "not found", the same as an id that does not exist. */
export function oneOf<T extends { id: string }>(rows: readonly Owned<T>[], patientId: string, id: string): T {
  return mine(rows, patientId).find((x) => x.id === id) ?? notFound();
}

/** The same key from the same account gives the first item again and makes no second one. */
export function createOnce<T extends { id: string }>(
  db: MockV3Db,
  rows: Owned<T>[],
  patientId: string,
  kind: string,
  key: string,
  make: () => T,
): T {
  const full = `${patientId}:${kind}:${key}`;
  const earlier = db.createdBy.get(full);
  if (earlier) return oneOf(rows, patientId, earlier);
  const data = make();
  rows.push({ patientId, data });
  db.createdBy.set(full, data.id);
  return data;
}

export function removeOwned<T extends { id: string }>(rows: Owned<T>[], patientId: string, id: string): void {
  const index = rows.findIndex((r) => r.patientId === patientId && r.data.id === id);
  if (index < 0) notFound();
  rows.splice(index, 1);
}

export const newestFirst = <T>(items: readonly T[], at: (item: T) => string): T[] =>
  [...items].sort((a, b) => Date.parse(at(b)) - Date.parse(at(a)));

export function paged<T>(items: readonly T[], query?: PageQuery): Paginated<T> {
  const { page, limit } = pageQuery(query);
  return {
    items: items.slice((page - 1) * limit, page * limit),
    page,
    limit,
    total: items.length,
    totalPages: Math.ceil(items.length / limit),
  };
}

/** No 0/O, 1/I/L: the code is read aloud at the desk. */
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const randomCode = (length: number): string =>
  Array.from({ length }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');
