import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { api } from '@/api';
import { configureAuthHandlers } from '@/api/client';
import { ApiError } from '@/api/errors';
import { historyKey, removeHistory } from '@/features/assistant/persistence';
import { t } from '@/i18n';
import { clearPersistedCache } from '@/lib/queryClient';
import { isMobileRole, type Branch, type LoginInput, type LoginResult, type SessionUser } from '@/types';

import { getSelectedBranch, loadBranch, selectBranch, selectedBranchId, subscribeBranch } from './branch';
import { tokenStore } from './tokenStore';

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

type SessionContextValue = {
  status: SessionStatus;
  user: SessionUser | null;
  /** Message shown on the sign-in screen after a forced sign-out (wrong role, expired). */
  notice: string | null;
  signIn: (input: LoginInput) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  /**
   * Switches hospital branch: signs out of the current branch (server + SecureStore), clears the
   * TanStack Query cache and the persisted cache, then selects `branch`. The caller opens sign-in.
   */
  switchBranch: (branch: Branch) => Promise<void>;
  clearNotice: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

/** Error thrown by signIn when the account's role is not a patient. Staff use the web portal. */
export class WrongRoleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WrongRoleError';
  }
}

function assertPatient(role: string): void {
  if (!isMobileRole(role)) throw new WrongRoleError(t('auth.wrongRole'));
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [user, setUser] = useState<SessionUser | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const mounted = useRef(true);

  const wipeLocal = useCallback(async () => {
    await tokenStore.clear();
    queryClient.cancelQueries().catch(() => undefined);
    queryClient.clear();
    await clearPersistedCache();
  }, [queryClient]);

  const forceSignOut = useCallback(
    async (message: string | null) => {
      await wipeLocal();
      if (!mounted.current) return;
      setUser(null);
      setNotice(message);
      setStatus('signedOut');
    },
    [wipeLocal],
  );

  // Restore the selected branch's session on start (sessions are stored per branch).
  const branchRef = useRef<string | null>(null);
  const restore = useCallback(async () => {
    await loadBranch();
    branchRef.current = selectedBranchId();
    const stored = await tokenStore.load();
    if (!mounted.current) return;
    if (stored.user && stored.tokens && isMobileRole(stored.user.role)) {
      setUser(stored.user);
      setStatus('signedIn');
    } else {
      if (stored.user) {
        await wipeLocal();
        // Older versions let doctors sign in; their chat can hold patient names and nobody could open it now.
        if (!isMobileRole(stored.user.role)) await removeHistory(historyKey(getSelectedBranch()?.id, stored.user.id));
      }
      if (!mounted.current) return;
      setUser(null);
      setStatus('signedOut');
    }
  }, [wipeLocal]);

  useEffect(() => {
    mounted.current = true;
    Promise.resolve()
      .then(restore)
      .catch(() => undefined);
    return () => {
      mounted.current = false;
    };
  }, [restore]);

  // One active branch: when the selection changes, the session shown is that branch's session.
  useEffect(
    () =>
      subscribeBranch(() => {
        const id = selectedBranchId();
        if (branchRef.current === null || id === branchRef.current) return;
        branchRef.current = id;
        restore().catch(() => undefined);
      }),
    [restore],
  );

  // Let the HTTP client refresh tokens and end the session on unrecoverable 401s.
  useEffect(() => {
    configureAuthHandlers({
      refresh: async () => {
        const refreshToken = tokenStore.getRefreshToken();
        if (!refreshToken) return null;
        const tokens = await api.auth.refresh(refreshToken);
        await tokenStore.saveTokens(tokens);
        return tokens.accessToken;
      },
      onSessionExpired: () => {
        forceSignOut(t('error.unauthorized')).catch(() => undefined);
      },
    });
    return () => configureAuthHandlers(null);
  }, [forceSignOut]);

  const completeSignIn = useCallback(
    async (result: LoginResult) => {
      if (!isMobileRole(result.user.role)) await wipeLocal();
      assertPatient(result.user.role);
      queryClient.clear();
      await tokenStore.save({ accessToken: result.accessToken, refreshToken: result.refreshToken }, result.user);
      // Confirm the role with the server too (ARCHITECTURE §4). Network errors keep the login result.
      try {
        const me = await api.auth.me();
        if (!isMobileRole(me.role)) await wipeLocal();
        assertPatient(me.role);
        const merged: SessionUser = { ...result.user, role: me.role, fullName: me.fullName || result.user.fullName };
        await tokenStore.save({ accessToken: result.accessToken, refreshToken: result.refreshToken }, merged);
        setUser(merged);
      } catch (error) {
        if (error instanceof WrongRoleError) throw error;
        if (error instanceof ApiError && (error.code === 'UNAUTHORIZED' || error.code === 'FORBIDDEN')) {
          await wipeLocal();
          throw error;
        }
        setUser(result.user);
      }
      setNotice(null);
      setStatus('signedIn');
    },
    [queryClient, wipeLocal],
  );

  const signIn = useCallback(
    async (input: LoginInput) => {
      const result = await api.auth.login(input);
      await completeSignIn(result);
    },
    [completeSignIn],
  );

  const signInDemo = useCallback(
    async () => {
      const result = await api.auth.demoLogin();
      await completeSignIn(result);
    },
    [completeSignIn],
  );

  const signOut = useCallback(async () => {
    const refreshToken = tokenStore.getRefreshToken();
    try {
      await api.auth.logout(refreshToken);
    } catch {
      // Signing out locally must always work, even offline.
    }
    await forceSignOut(null);
  }, [forceSignOut]);

  const switchBranch = useCallback(
    async (branch: Branch) => {
      if (tokenStore.getAccessToken()) {
        const refreshToken = tokenStore.getRefreshToken();
        try {
          await api.auth.logout(refreshToken);
        } catch {
          // Local sign-out must always work, even offline.
        }
      }
      await wipeLocal();
      branchRef.current = branch.id;
      await selectBranch(branch);
      if (!mounted.current) return;
      setUser(null);
      setNotice(null);
      setStatus('signedOut');
    },
    [wipeLocal],
  );

  const value = useMemo<SessionContextValue>(
    () => ({ status, user, notice, signIn, signInDemo, signOut, switchBranch, clearNotice: () => setNotice(null) }),
    [status, user, notice, signIn, signInDemo, signOut, switchBranch],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
