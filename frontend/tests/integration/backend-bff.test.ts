import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/backend/[...path]/route';
import { backendFetch } from '@/lib/api/http-client';
import * as session from '@/lib/auth/session-contract';

vi.mock('@/lib/api/http-client', () => ({ backendFetch: vi.fn() }));

describe('Sprint 02 authenticated backend BFF', () => {
  beforeEach(() => { vi.restoreAllMocks(); vi.mocked(backendFetch).mockReset(); });

  it('rejects requests without a session', async () => {
    vi.spyOn(session, 'getServerSessionToken').mockResolvedValue(null);
    const response = await GET(new NextRequest('http://localhost:3000/api/backend/appointments'), { params: Promise.resolve({ path: ['appointments'] }) });
    expect(response.status).toBe(401);
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it('rejects a cross-origin mutation before forwarding', async () => {
    const request = new NextRequest('http://localhost:3000/api/backend/queue/call-next', { method: 'POST', headers: { origin: 'http://attacker.test', host: 'localhost:3000' }, body: '{}' });
    const response = await POST(request, { params: Promise.resolve({ path: ['queue', 'call-next'] }) });
    expect(response.status).toBe(403);
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it('forwards an authenticated filtered read without exposing the JWT', async () => {
    vi.spyOn(session, 'getServerSessionToken').mockResolvedValue('test-only-jwt');
    vi.spyOn(session, 'getBackendAuthHeaders').mockResolvedValue({ Authorization: 'Bearer test-only-jwt' });
    vi.mocked(backendFetch).mockResolvedValue({ data: { items: [], total: 0, page: 1, limit: 20, totalPages: 0 }, error: null, status: 200 });
    const response = await GET(new NextRequest('http://localhost:3000/api/backend/appointments?date=2026-12-11'), { params: Promise.resolve({ path: ['appointments'] }) });
    expect(response.status).toBe(200);
    expect(backendFetch).toHaveBeenCalledWith('appointments?date=2026-12-11', expect.objectContaining({ headers: { Authorization: 'Bearer test-only-jwt' } }));
    expect(await response.text()).not.toContain('test-only-jwt');
  });

  it('forwards a validated JSON mutation and preserves backend status', async () => {
    vi.spyOn(session, 'getServerSessionToken').mockResolvedValue('test-only-jwt');
    vi.spyOn(session, 'getBackendAuthHeaders').mockResolvedValue({ Authorization: 'Bearer test-only-jwt' });
    vi.mocked(backendFetch).mockResolvedValue({ data: { id: 'synthetic-id' }, error: null, status: 201 });
    const request = new NextRequest('http://localhost:3000/api/backend/appointments', { method: 'POST', headers: { origin: 'http://localhost:3000', host: 'localhost:3000' }, body: JSON.stringify({ patientId: 'synthetic-patient' }) });
    const response = await POST(request, { params: Promise.resolve({ path: ['appointments'] }) });
    expect(response.status).toBe(201);
    expect(backendFetch).toHaveBeenCalledWith('appointments', expect.objectContaining({ method: 'POST', body: JSON.stringify({ patientId: 'synthetic-patient' }) }));
  });

  it('rejects path traversal before proxying', async () => {
    const response = await GET(new NextRequest('http://localhost:3000/api/backend/appointments'), { params: Promise.resolve({ path: ['appointments', '..'] }) });
    expect(response.status).toBe(404);
    expect(backendFetch).not.toHaveBeenCalled();
  });
});
