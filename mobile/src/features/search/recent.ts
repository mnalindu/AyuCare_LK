import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { addRecentSearch, parseRecentSearches } from './searchLogic';

/** AsyncStorage key of recent search texts (on this device only; no tokens). */
export const RECENT_SEARCHES_KEY = 'ayucare.search.recent';

export async function loadRecentSearches(): Promise<string[]> {
  try {
    return parseRecentSearches(await AsyncStorage.getItem(RECENT_SEARCHES_KEY));
  } catch {
    return [];
  }
}

/** Saves a search (most recent first, max 8, no duplicates) and returns the new list. */
export async function saveRecentSearch(query: string): Promise<string[]> {
  const next = addRecentSearch(await loadRecentSearches(), query);
  try {
    await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Recent searches are a convenience; a storage failure only loses the list.
  }
  return next;
}

export async function clearRecentSearches(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Nothing else to do.
  }
}

/** Recent searches for the search screen. */
export function useRecentSearches() {
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    loadRecentSearches().then((list) => {
      if (alive) setRecent(list);
    });
    return () => {
      alive = false;
    };
  }, []);
  const add = useCallback(async (query: string) => {
    const next = await saveRecentSearch(query);
    setRecent(next);
  }, []);
  const clear = useCallback(async () => {
    await clearRecentSearches();
    setRecent([]);
  }, []);
  return { recent, add, clear };
}
