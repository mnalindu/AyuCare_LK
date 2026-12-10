import { z } from 'zod';

jest.mock('@/config', () => ({
  API_URL: 'http://test.local/api/v1',
  USE_MOCK: false,
  MOCK_FAIL_RATE: 0,
  REQUEST_TIMEOUT_MS: 15000,
  APP_VERSION: '1.0.0',
  assertSafeConfig: jest.fn(),
}));

import { apiFetch, buildUrl, configureAuthHandlers } from '@/api/client';
import { ApiError, errorMessage } from '@/api/errors';
import { assertSafeConfig } from '@/config';
import { tokenStore } from '@/session/tokenStore';

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  } as unknown as Response;
}

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();

beforeEach(async () => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  configureAuthHandlers(null);
  await tokenStore.save({ accessToken: 'old', refreshToken: 'r1' }, { id: 'u1', role: 'PATIENT', fullName: 'Test' });
});

describe('apiFetch', () => {
  it('sends the bearer token and validates the response', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { id: 'x' }));
    const res = await apiFetch('/me', { schema: z.object({ id: z.string() }) });
    expect(res).toEqual({ id: 'x' });
    const init = fetchMock.mock.calls[0]?.[1];
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer old');
  });

  it('maps the NestJS error shape to ApiError', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(409, { statusCode: 409, message: 'That time was just taken.', code: 'SLOT_TAKEN' }));
    await expect(apiFetch('/x')).rejects.toMatchObject({ status: 409, code: 'CONFLICT', reason: 'SLOT_TAKEN' });
  });

  it('joins validation message arrays', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(400, { statusCode: 400, message: ['a', 'b'] }));
    await expect(apiFetch('/x')).rejects.toMatchObject({ code: 'BAD_REQUEST', message: 'a b' });
  });

  it('maps network failures to NETWORK', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    const error = await apiFetch('/x').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe('NETWORK');
    expect(errorMessage(error)).toMatch(/Cannot reach/);
  });

  it('rejects unexpected response shapes', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { nope: true }));
    await expect(apiFetch('/x', { schema: z.object({ id: z.string() }) })).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('refreshes once on 401 and retries with the new token', async () => {
    const refresh = jest.fn(async () => 'new');
    const onSessionExpired = jest.fn();
    configureAuthHandlers({ refresh, onSessionExpired });
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, {}))
      .mockResolvedValueOnce(jsonResponse(401, {}))
      .mockResolvedValueOnce(jsonResponse(200, { ok: 1 }))
      .mockResolvedValueOnce(jsonResponse(200, { ok: 2 }));
    const [a, b] = await Promise.all([apiFetch('/a'), apiFetch('/b')]);
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(onSessionExpired).not.toHaveBeenCalled();
    const lastHeaders = fetchMock.mock.calls[3]?.[1]?.headers as Record<string, string>;
    expect(lastHeaders.Authorization).toBe('Bearer new');
  });

  it('ends the session when refresh fails', async () => {
    const onSessionExpired = jest.fn();
    configureAuthHandlers({ refresh: async () => null, onSessionExpired });
    fetchMock.mockResolvedValueOnce(jsonResponse(401, {}));
    await expect(apiFetch('/a')).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('builds query strings and skips empty values', () => {
    expect(buildUrl('/x', { a: 1, b: '', c: undefined, d: 'x y' })).toBe('http://test.local/api/v1/x?a=1&d=x%20y');
  });
});

describe('assertSafeConfig', () => {
  it('throws when mock mode is on in a production build', () => {
    const real = jest.requireActual<typeof import('@/config')>('@/config');
    expect(() => real.assertSafeConfig(false, true)).toThrow(/production/);
    expect(() => real.assertSafeConfig(true, true)).not.toThrow();
    expect(() => real.assertSafeConfig(false, false)).not.toThrow();
    expect(assertSafeConfig).toBeDefined();
  });
});
