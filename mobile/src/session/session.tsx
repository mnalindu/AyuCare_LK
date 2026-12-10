import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { api } from '@/api';
import { configureAuthHandlers } from '@/api/client';
import { ApiError } from '@/api/errors';
import { t } from '@/i18n';
import { clearPersistedCache } from '@/lib/queryClient';
import { isMobileRole, type LoginInput, type LoginResult, type MobileRole, type SessionUser } from '@/types';

import { tokenStore } from './tokenStore';

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

type SessionContextValue = {
  status: SessionStatus;
  user: SessionUser | null;
  /** Message shown on the sign-in screen after a forced sign-out (wrong role, expired). */
  notice: string | null;
  signIn: (mode: MobileRole, input: LoginInput) => Promise<void>;
  signInDemo: (role: MobileRole) => Promise<void>;
  signOut: () => Promise<void>;
  clearNotice: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

/** Error thrown by signIn when the account's role does not match the chosen mode. */
export class WrongRoleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WrongRoleError';
  }
}

export function roleMismatchMessage(mode: MobileRole, role: string): string | null {
  if (role === mode) return null;
  if (!isMobileRole(role)) return t('auth.wrongRole');
  return mode === 'PATIENT' ? t('auth.wrongRolePatient') : t('auth.wrongRoleDoctor');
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

  // Restore session on start.
  useEffect(() => {
    mounted.current = true;
    (async () => {
      const stored = await tokenStore.load();
      if (!mounted.current) return;
      if (stored.user && stored.tokens && isMobileRole(stored.user.role)) {
        setUser(stored.user);
        setStatus('signedIn');
      } else {
        if (stored.user) await wipeLocal();
        setStatus('signedOut');
      }
    })();
    return () => {
      mounted.current = false;
    };
  }, [wipeLocal]);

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
    async (mode: MobileRole, result: LoginResult) => {
      const mismatch = roleMismatchMessage(mode, result.user.role);
      if (mismatch) {
        await wipeLocal();
        // Best effort: tell the server we're done with this token.
        throw new WrongRoleError(mismatch);
      }
      queryClient.clear();
      await tokenStore.save({ accessToken: result.accessToken, refreshToken: result.refreshToken }, result.user);
      // Confirm the role with the server too (ARCHITECTURE §4). Network errors keep the login result.
      try {
        const me = await api.auth.me();
        const meMismatch = roleMismatchMessage(mode, me.role);
        if (meMismatch) {
          await wipeLocal();
          throw new WrongRoleError(meMismatch);
        }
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
    async (mode: MobileRole, input: LoginInput) => {
      const result = await api.auth.login(mode, input);
      await completeSignIn(mode, result);
    },
    [completeSignIn],
  );

  const signInDemo = useCallback(
    async (role: MobileRole) => {
      const result = await api.auth.demoLogin(role);
      await completeSignIn(role, result);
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

  const value = useMemo<SessionContextValue>(
    () => ({ status, user, notice, signIn, signInDemo, signOut, clearNotice: () => setNotice(null) }),
    [status, user, notice, signIn, signInDemo, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
