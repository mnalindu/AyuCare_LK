import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { todayColombo } from './datetime';

const CHECK_MS = 60_000;

function subscribe(check: () => void): () => void {
  const timer = setInterval(check, CHECK_MS);
  // Timers stand still while the app is in the background.
  const sub = AppState.addEventListener('change', check);
  return () => {
    clearInterval(timer);
    sub.remove();
  };
}

const today = () => todayColombo();

/** Today in Colombo. Changes while a page stays open over midnight. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, today, today);
}
