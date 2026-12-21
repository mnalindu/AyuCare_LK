import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';

import { sanitizeKeyPart } from '@/session/tokenStore';

/**
 * Favourite doctors: ids only, in SecureStore (the choice of a doctor can say something about health).
 * One list per branch, tagged with the account; it is deleted when the patient signs out.
 */
const MAX = 50;
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const StoredSchema = z.object({ owner: z.string(), ids: z.array(z.string()).max(MAX) });

export const favouritesKey = (branchId: string) => `favourites.${sanitizeKeyPart(branchId)}`;

export async function loadFavourites(branchId: string, owner: string): Promise<string[]> {
  try {
    const text = await SecureStore.getItemAsync(favouritesKey(branchId), options);
    const parsed = text ? StoredSchema.safeParse(JSON.parse(text)) : null;
    return parsed?.success && parsed.data.owner === owner ? parsed.data.ids : [];
  } catch {
    return [];
  }
}

/** Writes run one after another, so the last press wins and sign-out comes after every write. */
let queue: Promise<unknown> = Promise.resolve();
/** Goes up on sign-out: a write that is still waiting is then dropped. */
let epoch = 0;

function inOrder<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
}

export function saveFavourites(branchId: string, owner: string, ids: string[]): Promise<void> {
  const startedIn = epoch;
  return inOrder(async () => {
    if (startedIn !== epoch) return;
    await SecureStore.setItemAsync(favouritesKey(branchId), JSON.stringify({ owner, ids: ids.slice(0, MAX) }), options);
  });
}

/** Part of signing out of a branch. Never throws. */
export async function clearFavourites(branchId: string): Promise<void> {
  epoch += 1;
  await inOrder(async () => {
    try {
      await SecureStore.deleteItemAsync(favouritesKey(branchId), options);
    } catch {
      // Nothing saved, or the store is not there.
    }
  });
}
