import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { SessionUserSchema, type AuthTokens, type SessionUser } from '@/types';

/**
 * Tokens and the session user live ONLY in SecureStore (Keychain / Keystore).
 * An in-memory copy avoids reading SecureStore on every request.
 * On web (not a supported target) values are kept in memory only.
 */
const KEYS = {
  access: 'ayucare.accessToken',
  refresh: 'ayucare.refreshToken',
  user: 'ayucare.user',
} as const;

type Stored = { tokens: AuthTokens | null; user: SessionUser | null };

let memory: Stored = { tokens: null, user: null };
const useSecureStore = Platform.OS !== 'web';

async function write(key: string, value: string | null): Promise<void> {
  if (!useSecureStore) return;
  if (value === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value);
}

async function read(key: string): Promise<string | null> {
  if (!useSecureStore) return null;
  return SecureStore.getItemAsync(key);
}

export const tokenStore = {
  /** Loads the persisted session into memory. Corrupt data is cleared. */
  async load(): Promise<Stored> {
    try {
      const [access, refresh, userJson] = await Promise.all([read(KEYS.access), read(KEYS.refresh), read(KEYS.user)]);
      if (!access || !userJson) {
        memory = { tokens: null, user: null };
        return memory;
      }
      const parsed = SessionUserSchema.safeParse(JSON.parse(userJson));
      if (!parsed.success) {
        await tokenStore.clear();
        return memory;
      }
      memory = { tokens: { accessToken: access, refreshToken: refresh }, user: parsed.data };
      return memory;
    } catch {
      await tokenStore.clear();
      return memory;
    }
  },

  async save(tokens: AuthTokens, user: SessionUser): Promise<void> {
    memory = { tokens, user };
    await Promise.all([
      write(KEYS.access, tokens.accessToken),
      write(KEYS.refresh, tokens.refreshToken),
      write(KEYS.user, JSON.stringify(user)),
    ]);
  },

  async saveTokens(tokens: AuthTokens): Promise<void> {
    memory = { ...memory, tokens };
    await Promise.all([write(KEYS.access, tokens.accessToken), write(KEYS.refresh, tokens.refreshToken)]);
  },

  async clear(): Promise<void> {
    memory = { tokens: null, user: null };
    await Promise.all([write(KEYS.access, null), write(KEYS.refresh, null), write(KEYS.user, null)]);
  },

  getAccessToken(): string | null {
    return memory.tokens?.accessToken ?? null;
  },

  getRefreshToken(): string | null {
    return memory.tokens?.refreshToken ?? null;
  },

  getUser(): SessionUser | null {
    return memory.user;
  },
};
