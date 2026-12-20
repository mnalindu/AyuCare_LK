import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { SessionUserSchema, type AuthTokens, type SessionUser } from '@/types';

import { selectedBranchId } from './branch';

/**
 * Tokens and the session user live ONLY in SecureStore (Keychain / Keystore).
 * An in-memory copy avoids reading SecureStore on every request.
 * On web (not a supported target) values are kept in memory only.
 */
/** SecureStore keys allow only letters, digits, '.', '-' and '_'. */
export function sanitizeKeyPart(id: string): string {
  const clean = id.replace(/[^A-Za-z0-9._-]/g, '_');
  return clean || '_';
}

/** Sessions are per hospital branch: `session.<branchId>.<field>`. One active branch at a time. */
export function sessionKeys(branchId: string) {
  const prefix = `session.${sanitizeKeyPart(branchId)}`;
  return { access: `${prefix}.accessToken`, refresh: `${prefix}.refreshToken`, user: `${prefix}.user` } as const;
}

type Stored = { tokens: AuthTokens | null; user: SessionUser | null };

/** In-memory copy, tagged with the branch it belongs to so one branch's token is never sent to another. */
let memory: Stored & { branchId: string } = { tokens: null, user: null, branchId: selectedBranchId() };

const active = (): Stored => (memory.branchId === selectedBranchId() ? memory : { tokens: null, user: null });
const useSecureStore = Platform.OS !== 'web';

/** Changes run one after the other, so deleting a session always comes after a write that started earlier. */
let changes: Promise<unknown> = Promise.resolve();
function inOrder(work: () => Promise<unknown>): Promise<void> {
  const run = changes.then(work).then(() => undefined);
  changes = run.catch(() => undefined);
  return run;
}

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
  /** Loads the selected branch's persisted session into memory. Corrupt data is cleared. */
  async load(): Promise<Stored> {
    const branchId = selectedBranchId();
    const k = sessionKeys(branchId);
    try {
      const [access, refresh, userJson] = await Promise.all([read(k.access), read(k.refresh), read(k.user)]);
      if (!access || !userJson) {
        memory = { tokens: null, user: null, branchId };
        return active();
      }
      const parsed = SessionUserSchema.safeParse(JSON.parse(userJson));
      if (!parsed.success) {
        await tokenStore.clear();
        return active();
      }
      memory = { tokens: { accessToken: access, refreshToken: refresh }, user: parsed.data, branchId };
      return active();
    } catch {
      await tokenStore.clear();
      return active();
    }
  },

  /** Id of the account saved for the selected branch. Reads only: the copy in memory is not changed. */
  async savedUserId(): Promise<string | null> {
    const current = active().user;
    if (current) return current.id;
    try {
      const parsed = SessionUserSchema.safeParse(JSON.parse((await read(sessionKeys(selectedBranchId()).user)) ?? 'null'));
      return parsed.success ? parsed.data.id : null;
    } catch {
      return null;
    }
  },

  async save(tokens: AuthTokens, user: SessionUser): Promise<void> {
    const branchId = selectedBranchId();
    const k = sessionKeys(branchId);
    memory = { tokens, user, branchId };
    await inOrder(() =>
      Promise.all([write(k.access, tokens.accessToken), write(k.refresh, tokens.refreshToken), write(k.user, JSON.stringify(user))]),
    );
  },

  async saveTokens(tokens: AuthTokens): Promise<void> {
    const branchId = selectedBranchId();
    if (memory.branchId !== branchId) return;
    const k = sessionKeys(branchId);
    memory = { ...memory, tokens };
    await inOrder(() => Promise.all([write(k.access, tokens.accessToken), write(k.refresh, tokens.refreshToken)]));
  },

  /** Clears the session of the selected branch (or of `branchId`). */
  async clear(branchId: string = selectedBranchId()): Promise<void> {
    if (memory.branchId === branchId || memory.branchId !== selectedBranchId()) {
      memory = { tokens: null, user: null, branchId: selectedBranchId() };
    }
    await tokenStore.forgetSaved(branchId);
  },

  /** Deletes the saved session but keeps it in memory, so the server can still be told about the sign-out. */
  async forgetSaved(branchId: string = selectedBranchId()): Promise<void> {
    const k = sessionKeys(branchId);
    await inOrder(() => Promise.all([write(k.access, null), write(k.refresh, null), write(k.user, null)]));
  },

  getAccessToken(): string | null {
    return active().tokens?.accessToken ?? null;
  },

  getRefreshToken(): string | null {
    return active().tokens?.refreshToken ?? null;
  },

  getUser(): SessionUser | null {
    return active().user;
  },
};
