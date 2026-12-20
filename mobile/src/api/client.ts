import type { z } from 'zod';

import { API_URL, REQUEST_TIMEOUT_MS } from '@/config';
import { getSelectedBranch } from '@/session/branch';
import { tokenStore } from '@/session/tokenStore';
import type { Branch } from '@/types';

import { ApiError, codeForStatus, NoBranchSelectedError } from './errors';

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type ApiFetchOptions<S extends z.ZodType | undefined = undefined> = {
  method?: Method;
  body?: unknown;
  /** Send the bearer token and handle 401 with one refresh + retry. Default true. */
  auth?: boolean;
  query?: Record<string, string | number | boolean | null | undefined>;
  /** Validates the response at the boundary. */
  schema?: S;
  timeoutMs?: number;
  /** For `Idempotency-Key`: a repeated POST with the same key gives the first result again. */
  idempotencyKey?: string;
  /** For `X-Reauth`: proof that the password was entered again. */
  reauthToken?: string;
  /** Call this branch's system instead of the selected one (public pages before a branch is saved). */
  branch?: Branch | null;
};

type Result<S> = S extends z.ZodType ? z.infer<S> : unknown;

/** Hooks the session layer plugs in, so the client never imports React. */
type AuthHandlers = {
  /** Returns a fresh access token, or null when refresh is impossible. */
  refresh: () => Promise<string | null>;
  /** Called when the session cannot be recovered (refresh failed). */
  onSessionExpired: () => void;
};

let authHandlers: AuthHandlers | null = null;
let refreshInFlight: Promise<string | null> | null = null;

const running = new Set<AbortController>();
/** Goes up at sign-out and branch switch; an answer that belongs to an older number is dropped. */
let generation = 0;

/** Stops every running request. Called at sign-out and branch switch, so no old answer reaches the next session. */
export function cancelAllRequests(): void {
  generation += 1;
  refreshInFlight = null;
  running.forEach((controller) => controller.abort());
  running.clear();
}

function assertCurrent(startedIn: number): void {
  if (startedIn !== generation) throw new ApiError(0, 'CANCELLED', 'Request cancelled');
}

export function configureAuthHandlers(handlers: AuthHandlers | null): void {
  authHandlers = handlers;
}

/** Single-flight refresh: concurrent 401s share one refresh request. */
function refreshOnce(): Promise<string | null> {
  if (!authHandlers) return Promise.resolve(null);
  if (!refreshInFlight) {
    const refresh: Promise<string | null> = authHandlers
      .refresh()
      .catch(() => null)
      .finally(() => {
        if (refreshInFlight === refresh) refreshInFlight = null;
      });
    refreshInFlight = refresh;
  }
  return refreshInFlight;
}

export type BaseUrlEnv = {
  isDev: boolean;
  /** `EXPO_PUBLIC_API_URL`: honoured only in development, for a local branch backend. */
  devOverride: string;
  branch: Branch | null;
};

const currentEnv = (branch?: Branch | null): BaseUrlEnv => ({
  isDev: __DEV__,
  devOverride: API_URL,
  branch: branch === undefined ? getSelectedBranch() : branch,
});

/** The development override in effect (empty in release builds or when unset). Shown in Profile → About. */
export function activeDevOverride(env: Pick<BaseUrlEnv, 'isDev' | 'devOverride'> = currentEnv()): string {
  return env.isDev ? env.devOverride.replace(/\/+$/, '') : '';
}

/** Release builds talk to https backends only. */
export function assertSecureUrl(url: string, isDev: boolean): string {
  if (!isDev && !/^https:\/\//i.test(url)) throw new ApiError(0, 'INSECURE_URL', 'Backend URL must use https');
  return url;
}

/**
 * Base URL of every request: the selected branch's `apiBaseUrl`. In development `EXPO_PUBLIC_API_URL`
 * overrides it (local backend). No branch -> `NoBranchSelectedError`. Non-dev builds reject non-https.
 */
export function resolveBaseUrl(env: BaseUrlEnv = currentEnv()): string {
  const override = activeDevOverride(env);
  if (override) return override;
  if (!env.branch) throw new NoBranchSelectedError();
  return assertSecureUrl(env.branch.apiBaseUrl.replace(/\/+$/, ''), env.isDev);
}

export function buildUrl(path: string, query?: ApiFetchOptions['query'], baseUrl: string = resolveBaseUrl()): string {
  const base = `${baseUrl.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return base;
  const params = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return params.length ? `${base}?${params.join('&')}` : base;
}

/** Reads `{ statusCode, message, code? }` (NestJS filter shape). */
async function toApiError(response: Response): Promise<ApiError> {
  let message = '';
  let reason: string | null = null;
  try {
    const body: unknown = await response.json();
    if (body && typeof body === 'object') {
      const rec = body as Record<string, unknown>;
      const raw = rec.message;
      if (typeof raw === 'string') message = raw;
      else if (Array.isArray(raw)) message = raw.filter((m) => typeof m === 'string').join(' ');
      if (typeof rec.code === 'string') reason = rec.code;
      else if (typeof rec.error === 'string' && /^[A-Z_]+$/.test(rec.error)) reason = rec.error;
    }
  } catch {
    // Non-JSON error body: keep defaults.
  }
  return new ApiError(response.status, codeForStatus(response.status), message, reason);
}

async function rawRequest(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const startedIn = generation;
  const controller = new AbortController();
  running.add(controller);
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    assertCurrent(startedIn);
    if (controller.signal.aborted) throw new ApiError(0, 'TIMEOUT', 'Request timed out');
    throw new ApiError(0, 'NETWORK', error instanceof Error ? error.name : 'Network error');
  } finally {
    clearTimeout(timer);
    running.delete(controller);
  }
}

/**
 * The only place the app talks HTTP. Never logs bodies or tokens.
 * Maps non-2xx to ApiError, retries once after refreshing on 401, validates with `schema`.
 */
export async function apiFetch<S extends z.ZodType | undefined = undefined>(
  path: string,
  options: ApiFetchOptions<S> = {},
): Promise<Result<S>> {
  const { method = 'GET', body, auth = true, query, schema, timeoutMs = REQUEST_TIMEOUT_MS, branch, idempotencyKey, reauthToken } = options;
  const url = buildUrl(path, query, resolveBaseUrl(currentEnv(branch)));
  const startedIn = generation;

  const send = (token: string | null): Promise<Response> => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    if (reauthToken) headers['X-Reauth'] = reauthToken;
    return rawRequest(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }, timeoutMs);
  };

  let response = await send(auth ? tokenStore.getAccessToken() : null);

  assertCurrent(startedIn);
  if (response.status === 401 && auth) {
    const newToken = await refreshOnce();
    assertCurrent(startedIn);
    if (newToken) response = await send(newToken);
    assertCurrent(startedIn);
    if (!newToken || response.status === 401) {
      authHandlers?.onSessionExpired();
      throw new ApiError(401, 'UNAUTHORIZED', 'Session expired');
    }
  }

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as Result<S>;

  let data: unknown;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : undefined;
  } catch {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'Response was not valid JSON');
  }
  assertCurrent(startedIn);

  if (schema) {
    const parsed = schema.safeParse(data);
    if (!parsed.success) throw new ApiError(response.status, 'INVALID_RESPONSE', 'Unexpected response shape');
    return parsed.data as Result<S>;
  }
  return data as Result<S>;
}
