import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SprintGuard } from '@/components/layout/sprint-guard';
import { backendFetch } from '@/lib/api/http-client';
import { getServerSessionToken } from '@/lib/auth/session-contract';
import { StaffRole } from '@/types/auth';
vi.mock('@/lib/api/http-client', () => ({ backendFetch: vi.fn() }));
vi.mock('@/lib/auth/session-contract', () => ({ getServerSessionToken: vi.fn(), getBackendAuthHeaders: vi.fn().mockResolvedValue({ Authorization: 'Bearer synthetic-test-session' }) }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`Redirect:${url}`); } }));
const children = <p>Protected scheduling view</p>;
beforeEach(() => { vi.clearAllMocks(); vi.mocked(getServerSessionToken).mockResolvedValue('synthetic-test-session'); });
describe('Sprint route authorization', () => {
  it('redirects absent sessions before reading the backend', async () => {
    vi.mocked(getServerSessionToken).mockResolvedValue(null);
    await expect(SprintGuard({ children })).rejects.toThrow('Redirect:/login?reason=session_expired');
    expect(backendFetch).not.toHaveBeenCalled();
  });
  it('redirects backend-rejected sessions', async () => {
    vi.mocked(backendFetch).mockResolvedValue({ data: null, error: null, status: 401 });
    await expect(SprintGuard({ children })).rejects.toThrow('Redirect:/login?reason=session_expired');
  });
  it('does not show protected content when session verification is unavailable', async () => {
    vi.mocked(backendFetch).mockResolvedValue({ data: null, error: null, status: 503 });
    render(await SprintGuard({ children })); expect(screen.getByRole('alert')).toHaveTextContent('verification unavailable');
    expect(screen.queryByText('Protected scheduling view')).not.toBeInTheDocument();
  });
  it('uses the backend role and rejects pharmacist access', async () => {
    vi.mocked(backendFetch).mockResolvedValue({ data: { id: 'synthetic', email: 'staff@example.test', role: StaffRole.PHARMACIST }, error: null, status: 200 });
    render(await SprintGuard({ children })); expect(screen.getByRole('alert')).toHaveTextContent('Access restricted');
  });
  it('allows receptionists to manage and doctors only to read scheduling', async () => {
    vi.mocked(backendFetch).mockResolvedValue({ data: { id: 'synthetic', email: 'staff@example.test', role: StaffRole.RECEPTIONIST }, error: null, status: 200 });
    const view = render(await SprintGuard({ children, managementOnly: true })); expect(screen.getByText('Protected scheduling view')).toBeInTheDocument(); view.unmount();
    vi.mocked(backendFetch).mockResolvedValue({ data: { id: 'synthetic', email: 'staff@example.test', role: StaffRole.DOCTOR }, error: null, status: 200 });
    render(await SprintGuard({ children, managementOnly: true })); expect(screen.getByText('Access restricted')).toBeInTheDocument();
  });
});
