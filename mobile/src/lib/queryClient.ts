import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { isRetryable } from '@/api/errors';
import { loadBranch, selectedBranchId } from '@/session/branch';
import { tokenStore } from '@/session/tokenStore';

import { cacheEpoch, destroyCacheKey, open, seal } from './secureCache';

/** The old cache: plain text. It is only ever deleted now. */
export const CACHE_KEY = 'ayucare.queryCache.v1';
/** The saved cache, encrypted (see secureCache.ts). */
export const ENCRYPTED_CACHE_KEY = 'ayucare.queryCache.v2';
const SAVE_DELAY_MS = 1000;
export const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: CACHE_MAX_AGE_MS,
        refetchOnReconnect: true,
        refetchOnWindowFocus: true,
        retry: (failureCount, error) => failureCount < 2 && isRetryable(error),
      },
      mutations: {
        // Writes need a connection: no offline queueing in v1.
        networkMode: 'online',
        retry: false,
      },
    },
  });
}

/** Branch and account the saved cache belongs to. Part of the encryption, so another one cannot open it. */
function ownerOf(accountId: string | null | undefined): string[] | null {
  return accountId ? ['queries', selectedBranchId(), accountId] : null;
}

type PendingSave = { client: PersistedClient; owner: string[]; startedIn: number };
let pending: PendingSave | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let storage: Promise<unknown> = Promise.resolve();

/** File operations run one after the other, so a deletion is never followed by an older write. */
function inOrder(work: () => Promise<void>): Promise<void> {
  const run = storage.then(work).catch(() => undefined);
  storage = run;
  return run;
}

function dropPendingSave(): void {
  pending = null;
  if (timer) clearTimeout(timer);
  timer = null;
}

/** Writes the waiting save now (also called when the app goes to the background). */
export function flushPersistedCache(): Promise<void> {
  const save = pending;
  dropPendingSave();
  return inOrder(async () => {
    if (!save || save.startedIn !== cacheEpoch()) return;
    const sealed = await seal(JSON.stringify(save.client), save.owner, save.startedIn);
    if (sealed && save.startedIn === cacheEpoch()) await AsyncStorage.setItem(ENCRYPTED_CACHE_KEY, sealed);
  });
}

function isPersistedClient(value: unknown): value is PersistedClient {
  if (typeof value !== 'object' || value === null) return false;
  const { timestamp, clientState } = value as Record<string, unknown>;
  return typeof timestamp === 'number' && typeof clientState === 'object' && clientState !== null && 'queries' in clientState && Array.isArray(clientState.queries);
}

/** The 24 hours count from the moment the server sent the data, not from the last save. */
const isFresh = (dataUpdatedAt: number) => Date.now() - dataUpdatedAt <= CACHE_MAX_AGE_MS;

/** Saves the query cache encrypted, and only for a signed-in patient. Never throws. */
export const queryPersister: Persister = {
  persistClient: (client) => {
    const owner = ownerOf(tokenStore.getUser()?.id);
    if (!owner) return;
    pending = { client, owner, startedIn: cacheEpoch() };
    timer ??= setTimeout(() => {
      flushPersistedCache().catch(() => undefined);
    }, SAVE_DELAY_MS);
  },
  restoreClient: async () => {
    try {
      await AsyncStorage.removeItem(CACHE_KEY);
      await loadBranch();
      const owner = ownerOf(await tokenStore.savedUserId());
      if (!owner) {
        await clearPersistedCache();
        return undefined;
      }
      const sealed = await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY);
      const text = sealed ? await open(sealed, owner) : null;
      const client: unknown = text ? JSON.parse(text) : null;
      if (isPersistedClient(client)) {
        const queries = client.clientState.queries.filter((q) => isFresh(q.state.dataUpdatedAt));
        return { ...client, clientState: { ...client.clientState, queries } };
      }
      await AsyncStorage.removeItem(ENCRYPTED_CACHE_KEY);
    } catch {
      // Unreadable storage is an empty cache.
    }
    return undefined;
  },
  removeClient: () => {
    dropPendingSave();
    return inOrder(() => AsyncStorage.removeItem(ENCRYPTED_CACHE_KEY));
  },
};

/** Only successful reads of the last 24 hours are saved, and patient data only of the selected branch. */
export function shouldPersistQuery(query: { queryKey: readonly unknown[]; state: { status: string; dataUpdatedAt: number } }): boolean {
  if (query.state.status !== 'success' || !isFresh(query.state.dataUpdatedAt)) return false;
  return query.queryKey[0] !== 'patient' || query.queryKey[1] === selectedBranchId();
}

/** Sign-out, branch switch and account change: deletes the saved cache (old and new) and its key. */
export async function clearPersistedCache(): Promise<void> {
  dropPendingSave();
  const keyGone = destroyCacheKey();
  await inOrder(() => AsyncStorage.multiRemove([CACHE_KEY, ENCRYPTED_CACHE_KEY]));
  await keyGone;
}

let wired = false;

/** Connects TanStack Query to NetInfo (online) and AppState (focus). Call once. */
export function wireReactNativeManagers(): void {
  if (wired) return;
  wired = true;
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    }),
  );
  if (Platform.OS !== 'web') {
    const onChange = (status: AppStateStatus) => {
      focusManager.setFocused(status === 'active');
      if (status === 'background') flushPersistedCache().catch(() => undefined);
    };
    AppState.addEventListener('change', onChange);
  }
}
