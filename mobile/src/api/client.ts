import type { z } from 'zod';

import { API_URL, REQUEST_TIMEOUT_MS } from '@/config';
import { tokenStore } from '@/session/tokenStore';

import { ApiError, codeForStatus } from './errors';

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
  /** Absolute base URL for this call (e.g. a branch's `apiBaseUrl`). Default `EXPO_PUBLIC_API_URL`. */
  baseUrl?: string;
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

export function configureAuthHandlers(handlers: AuthHandlers | null): void {
  authHandlers = handlers;
}

/** Single-flight refresh: concurrent 401s share one refresh request. */
function refreshOnce(): Promise<string | null> {
  if (!authHandlers) return Promise.resolve(null);
  if (!refreshInFlight) {
    const handlers = authHandlers;
    refreshInFlight = handlers
      .refresh()
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export function buildUrl(path: string, query?: ApiFetchOptions['query'], baseUrl: string = API_URL): string {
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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) throw new ApiError(0, 'TIMEOUT', 'Request timed out');
    throw new ApiError(0, 'NETWORK', error instanceof Error ? error.name : 'Network error');
  } finally {
    clearTimeout(timer);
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
  const { method = 'GET', body, auth = true, query, schema, timeoutMs = REQUEST_TIMEOUT_MS, baseUrl = API_URL } = options;
  if (!baseUrl) throw new ApiError(0, 'NETWORK', 'EXPO_PUBLIC_API_URL is not set');
  const url = buildUrl(path, query, baseUrl);

  const send = (token: string | null): Promise<Response> => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    return rawRequest(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }, timeoutMs);
  };

  let response = await send(auth ? tokenStore.getAccessToken() : null);

  if (response.status === 401 && auth) {
    const newToken = await refreshOnce();
    if (newToken) response = await send(newToken);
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

  if (schema) {
    const parsed = schema.safeParse(data);
    if (!parsed.success) throw new ApiError(response.status, 'INVALID_RESPONSE', 'Unexpected response shape');
    return parsed.data as Result<S>;
  }
  return data as Result<S>;
}
