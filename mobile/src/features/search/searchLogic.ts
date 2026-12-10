import { searchBranches } from '@/api/directory';
import type { Branch, Directory, HospitalChain, PublicDoctor } from '@/types';

/** Pure search helpers (no React, no storage) so they can be unit tested. */

export const SEARCH_DEBOUNCE_MS = 250;
export const MAX_RECENT_SEARCHES = 8;

export type SearchFilter = 'all' | 'doctors';

export type SearchGroupKey = 'doctors' | 'specialties' | 'services' | 'hospitals';

export type SearchGroup =
  | { key: 'doctors'; items: PublicDoctor[] }
  | { key: 'specialties'; items: { name: string; doctorCount: number }[] }
  | { key: 'services'; items: string[] }
  | { key: 'hospitals'; items: { branch: Branch; chain: HospitalChain | null }[] };

export type SearchInput = {
  query: string;
  /** Public doctors of the selected branch (undefined while loading or without a branch). */
  doctors?: PublicDoctor[];
  /** Hospital directory (chains and branches). */
  directory?: Directory;
  /** The selected branch (its services are searched). */
  branch: Branch | null;
  filter?: SearchFilter;
};

/** Lower case, trimmed, inner whitespace collapsed. */
export function normalizeQuery(query: string): string {
  return query.trim().replace(/\s+/g, ' ').toLowerCase();
}

function includes(text: string, needle: string): boolean {
  return text.toLowerCase().includes(needle);
}

/** Every word of the query must appear somewhere in the text ("cardio dr" matches "Dr ... Cardiology"). */
function matchesAllWords(haystack: string, needle: string): boolean {
  return needle.split(' ').every((word) => includes(haystack, word));
}

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

/**
 * Grouped results in a fixed order: doctors, specialties, services, hospitals. Empty groups are left out.
 * An empty query returns nothing, except the doctors filter which lists every doctor of the branch.
 */
export function searchAll({ query, doctors, directory, branch, filter = 'all' }: SearchInput): SearchGroup[] {
  const needle = normalizeQuery(query);
  const doctorList = doctors ?? [];

  if (!needle) {
    if (filter === 'doctors' && doctorList.length) return [{ key: 'doctors', items: [...doctorList] }];
    return [];
  }

  const groups: SearchGroup[] = [];

  const doctorHits = doctorList.filter((d) => matchesAllWords(`${d.fullName} ${d.specialty}`, needle));
  if (doctorHits.length) groups.push({ key: 'doctors', items: doctorHits });
  if (filter === 'doctors') return groups;

  const specialties = uniqueSorted(doctorList.map((d) => d.specialty)).filter((s) => matchesAllWords(s, needle));
  if (specialties.length) {
    groups.push({
      key: 'specialties',
      items: specialties.map((name) => ({ name, doctorCount: doctorList.filter((d) => d.specialty === name).length })),
    });
  }

  const services = uniqueSorted(branch?.services ?? []).filter((s) => matchesAllWords(s, needle));
  if (services.length) groups.push({ key: 'services', items: services });

  if (directory) {
    const hospitals = searchBranches(directory, needle)
      .filter((b) => b.isActive)
      .map((b) => ({ branch: b, chain: directory.chains.find((c) => c.id === b.chainId) ?? null }));
    if (hospitals.length) groups.push({ key: 'hospitals', items: hospitals });
  }

  return groups;
}

/** Total number of results across groups. */
export function countResults(groups: SearchGroup[]): number {
  return groups.reduce((sum, g) => sum + g.items.length, 0);
}

/**
 * Adds a search to the recent list: trimmed, most recent first, de-duplicated without regard to case
 * or spacing, capped at `MAX_RECENT_SEARCHES`. Blank text leaves the list unchanged.
 */
export function addRecentSearch(list: readonly string[], query: string, max: number = MAX_RECENT_SEARCHES): string[] {
  const text = query.trim().replace(/\s+/g, ' ');
  if (!text) return [...list];
  const key = normalizeQuery(text);
  return [text, ...list.filter((q) => normalizeQuery(q) !== key)].slice(0, max);
}

/** Recent list read from storage: strings only, de-duplicated, capped. Anything else gives an empty list. */
export function parseRecentSearches(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const strings = value.filter((v): v is string => typeof v === 'string');
    return strings.reduceRight<string[]>((acc, q) => addRecentSearch(acc, q), []);
  } catch {
    return [];
  }
}

/** Weekday numbers (0 = Sunday) in Monday-first order without duplicates. */
export function orderWeekdays(days: readonly number[]): number[] {
  const valid = Array.from(new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)));
  return valid.sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
}
