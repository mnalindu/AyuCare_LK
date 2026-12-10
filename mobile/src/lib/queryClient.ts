import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { isApiError, isRetryable } from '@/api/errors';

export const CACHE_KEY = 'ayucare.queryCache.v1';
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

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: CACHE_KEY,
  throttleTime: 1000,
});

/** Only successful reads are persisted (never errors or pending states). */
export function shouldPersistQuery(query: { state: { status: string } }): boolean {
  return query.state.status === 'success';
}

export async function clearPersistedCache(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch {
    // Nothing to clear.
  }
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
    const onChange = (status: AppStateStatus) => focusManager.setFocused(status === 'active');
    AppState.addEventListener('change', onChange);
  }
}

export function isUnauthorized(error: unknown): boolean {
  return isApiError(error) && error.code === 'UNAUTHORIZED';
}
