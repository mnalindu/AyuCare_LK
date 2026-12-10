import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import { BranchSchema, type Branch } from '@/types';

/** AsyncStorage key of the selected hospital branch (not a secret: no tokens or personal data). */
export const BRANCH_STORAGE_KEY = 'ayucare.branch';

type BranchState = { branch: Branch | null; ready: boolean };

let state: BranchState = { branch: null, ready: false };
let loading: Promise<Branch | null> | null = null;
const listeners = new Set<() => void>();

function setState(next: BranchState) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Reads the saved branch once (validated). Safe to call many times. */
export function loadBranch(): Promise<Branch | null> {
  if (state.ready) return Promise.resolve(state.branch);
  if (!loading) {
    loading = (async () => {
      let branch: Branch | null = null;
      try {
        const raw = await AsyncStorage.getItem(BRANCH_STORAGE_KEY);
        if (raw) {
          const parsed = BranchSchema.safeParse(JSON.parse(raw));
          branch = parsed.success ? parsed.data : null;
        }
      } catch {
        branch = null;
      }
      // A selection made while loading wins over the stored value.
      if (!state.ready) setState({ branch, ready: true });
      loading = null;
      return state.branch;
    })();
  }
  return loading;
}

/** The selected branch right now (null until loaded or when none is chosen). */
export function getSelectedBranch(): Branch | null {
  return state.branch;
}

/** Key part used when no branch is selected (query keys, storage namespaces, mock db). */
export const NO_BRANCH_ID = 'none';

/** Branch id of the selection, or `NO_BRANCH_ID`. */
export function selectedBranchId(): string {
  return state.branch?.id ?? NO_BRANCH_ID;
}

/** Reacts to changes of the selected branch (non-React callers, e.g. the session layer). */
export function subscribeBranch(listener: () => void): () => void {
  return subscribe(listener);
}

export async function selectBranch(branch: Branch): Promise<void> {
  setState({ branch, ready: true });
  try {
    await AsyncStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(branch));
  } catch {
    // Kept in memory for this run.
  }
}

export async function clearBranch(): Promise<void> {
  setState({ branch: null, ready: true });
  try {
    await AsyncStorage.removeItem(BRANCH_STORAGE_KEY);
  } catch {
    // Nothing saved.
  }
}

/** Selected branch and whether the saved value has been read. */
export function useBranch(): BranchState & { selectBranch: typeof selectBranch; clearBranch: typeof clearBranch } {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => state);
  useEffect(() => {
    if (!snapshot.ready) loadBranch().catch(() => undefined);
  }, [snapshot.ready]);
  return { ...snapshot, selectBranch, clearBranch };
}

/** Selected branch id for query keys (`NO_BRANCH_ID` when none is chosen). */
export function useBranchId(): string {
  return useBranch().branch?.id ?? NO_BRANCH_ID;
}

/** Tests only: forget the in-memory selection. */
export function resetBranchStoreForTests(): void {
  loading = null;
  setState({ branch: null, ready: false });
}
