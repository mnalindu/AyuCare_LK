import { AESEncryptionKey, AESKeySize, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * AES-GCM for health data kept on the phone. The key lives only in SecureStore and is made anew for
 * every sign-in; deleting it makes everything sealed with it unreadable. Nothing here throws: a missing
 * key, a damaged text or a broken key store means "nothing saved".
 */
export const CACHE_SECRET_NAME = 'ayucare.cacheKey';

const supported = Platform.OS !== 'web';
/** Readable only while the phone is unlocked, and never copied to another phone by a backup. */
const storeOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

let inMemory: AESEncryptionKey | null = null;
/** Goes up when the key is deleted, so work started for the old session cannot finish for the new one. */
let epoch = 0;
let chain: Promise<unknown> = Promise.resolve();
/** After sign-out no key is made until the next session, so a late message cannot be saved. */
let closed = false;
/** The old key could not be deleted; it must not be used again, only written over. */
let discardSaved = false;

/** One key operation at a time: a deletion never overtakes a key that is still being written. */
function inOrder<T>(work: () => Promise<T>): Promise<T> {
  const run = chain.then(work, work);
  chain = run.catch(() => undefined);
  return run;
}

function getKey(startedIn: number, create: boolean): Promise<AESEncryptionKey | null> {
  return inOrder(async () => {
    if (startedIn !== epoch) return null;
    if (inMemory) return inMemory;
    const saved = discardSaved ? null : await SecureStore.getItemAsync(CACHE_SECRET_NAME, storeOptions);
    if (saved) {
      try {
        const key = await AESEncryptionKey.import(saved, 'base64');
        if (startedIn !== epoch) return null;
        inMemory = key;
        return key;
      } catch {
        // Damaged key: what it sealed is lost, a new one is made when something is saved.
      }
    }
    if (!create || closed) return null;
    const key = await AESEncryptionKey.generate(AESKeySize.AES256);
    await SecureStore.setItemAsync(CACHE_SECRET_NAME, await key.encoded('base64'), storeOptions);
    discardSaved = false;
    if (startedIn !== epoch) return null;
    inMemory = key;
    return key;
  });
}

export function cacheEpoch(): number {
  return epoch;
}

/**
 * Encrypts `text`. `owner` (purpose, branch, account) must be the same when opening it. `startedIn` is the
 * `cacheEpoch()` at the moment the save was asked for. Null when not possible or no longer wanted.
 */
export async function seal(text: string, owner: readonly string[], startedIn: number): Promise<string | null> {
  if (!supported || startedIn !== epoch) return null;
  try {
    const key = await getKey(startedIn, true);
    if (!key) return null;
    const encoder = new TextEncoder();
    // No nonce is passed: the library makes a new random one for each write.
    const sealed = await aesEncryptAsync(encoder.encode(text), key, { additionalData: encoder.encode(JSON.stringify(owner)) });
    const result = await sealed.combined('base64');
    return startedIn === epoch ? result : null;
  } catch {
    return null;
  }
}

/** Decrypts what `seal` made for the same `owner`; null when it is damaged, foreign or the key is gone. */
export async function open(sealed: string, owner: readonly string[]): Promise<string | null> {
  if (!supported) return null;
  const startedIn = epoch;
  try {
    const key = await getKey(startedIn, false);
    if (!key) return null;
    const bytes = await aesDecryptAsync(AESSealedData.fromCombined(sealed), key, {
      additionalData: new TextEncoder().encode(JSON.stringify(owner)),
    });
    return startedIn === epoch ? new TextDecoder().decode(bytes) : null;
  } catch {
    return null;
  }
}

/** Deletes the key (sign-out, branch switch, account change). Everything sealed before is unreadable from now on. */
export async function destroyCacheKey(): Promise<void> {
  epoch += 1;
  inMemory = null;
  closed = true;
  discardSaved = true;
  if (!supported) return;
  await inOrder(async () => {
    try {
      await SecureStore.deleteItemAsync(CACHE_SECRET_NAME, storeOptions);
      discardSaved = false;
    } catch {
      discardSaved = true;
      // The next key is written over it, and a start without a session tries to delete it again.
    }
  });
}

/** A session has started: a key may be made when something is saved. */
export function allowCacheKey(): void {
  closed = false;
}

/** Tests only: forget the key in memory, as after a restart. */
export function forgetCacheSecretForTests(): void {
  inMemory = null;
}
