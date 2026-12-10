import AsyncStorage from '@react-native-async-storage/async-storage';

import { DIRECTORY_URL, REQUEST_TIMEOUT_MS, USE_MOCK } from '@/config';
import { sampleDirectory } from '@/config/directory.sample';
import { DirectorySchema, type Branch, type Directory, type HospitalChain } from '@/types';

import { ApiError, codeForStatus } from './errors';

/** Offline copy of the last good remote directory. */
export const DIRECTORY_CACHE_KEY = 'ayucare.directory.v1';

export type DirectorySource = 'remote' | 'sample' | 'none';

export type DirectoryEnv = {
  isDev: boolean;
  useMock: boolean;
  directoryUrl: string;
};

export const EMPTY_DIRECTORY: Directory = { chains: [], branches: [] };

const defaultEnv = (): DirectoryEnv => ({ isDev: __DEV__, useMock: USE_MOCK, directoryUrl: DIRECTORY_URL });

/**
 * Where the hospital list comes from:
 * - a directory URL with mock mode off -> the remote JSON;
 * - development or mock mode -> the bundled sample (sample names, never shipped as partners);
 * - a release build without a directory URL -> nothing (the UI shows "No hospitals available yet").
 */
export function resolveDirectorySource(env: DirectoryEnv): DirectorySource {
  if (env.directoryUrl && !env.useMock) return 'remote';
  if (env.isDev || env.useMock) return 'sample';
  return 'none';
}

async function readCache(): Promise<Directory | null> {
  try {
    const raw = await AsyncStorage.getItem(DIRECTORY_CACHE_KEY);
    if (!raw) return null;
    const parsed = DirectorySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function fetchRemote(url: string): Promise<Directory> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) throw new ApiError(0, 'TIMEOUT', 'Request timed out');
    throw new ApiError(0, 'NETWORK', error instanceof Error ? error.name : 'Network error');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw new ApiError(response.status, codeForStatus(response.status), 'Directory unavailable');
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'Directory was not valid JSON');
  }
  const parsed = DirectorySchema.safeParse(data);
  if (!parsed.success) throw new ApiError(response.status, 'INVALID_RESPONSE', 'Unexpected directory shape');
  return parsed.data;
}

/** Only active branches whose chain exists; chains without an active branch are dropped. */
export function activeDirectory(directory: Directory): Directory {
  const chainIds = new Set(directory.chains.map((c) => c.id));
  const branches = directory.branches.filter((b) => b.isActive && chainIds.has(b.chainId));
  const used = new Set(branches.map((b) => b.chainId));
  return { chains: directory.chains.filter((c) => used.has(c.id)), branches };
}

/** Loads the hospital directory (validated). Remote failures fall back to the cached copy. */
export async function getDirectory(env: DirectoryEnv = defaultEnv()): Promise<Directory> {
  const source = resolveDirectorySource(env);
  if (source === 'none') return EMPTY_DIRECTORY;
  if (source === 'sample') return activeDirectory(sampleDirectory);
  try {
    const directory = await fetchRemote(env.directoryUrl);
    AsyncStorage.setItem(DIRECTORY_CACHE_KEY, JSON.stringify(directory)).catch(() => undefined);
    return activeDirectory(directory);
  } catch (error) {
    const cached = await readCache();
    if (cached) return activeDirectory(cached);
    throw error;
  }
}

export function branchesOf(directory: Directory, chainId: string): Branch[] {
  return directory.branches.filter((b) => b.chainId === chainId);
}

export function chainOf(directory: Directory, branch: Branch | null): HospitalChain | null {
  if (!branch) return null;
  return directory.chains.find((c) => c.id === branch.chainId) ?? null;
}

function matches(text: string, needle: string): boolean {
  return text.toLowerCase().includes(needle);
}

/** Branches whose name, city, chain or services match the search text. */
export function searchBranches(directory: Directory, query: string): Branch[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return directory.branches.filter((b) => {
    const chain = directory.chains.find((c) => c.id === b.chainId);
    return (
      matches(b.name, needle) ||
      matches(b.city, needle) ||
      (chain ? matches(chain.name, needle) || matches(chain.shortName, needle) : false) ||
      b.services.some((s) => matches(s, needle))
    );
  });
}
