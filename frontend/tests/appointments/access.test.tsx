import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { navigationForRole } from '@/components/layout/navigation';
import { SprintGuard } from '@/components/layout/sprint-guard';
import { getServerSessionToken } from '@/lib/auth/session-contract';
import { backendFetch } from '@/lib/api/http-client';
import { StaffRole } from '@/types/auth';

vi.mock('@/lib/auth/session-contract', () => ({
  getServerSessionToken: vi.fn(),
  getBackendAuthHeaders: vi.fn().mockResolvedValue({ Authorization: 'Bearer synthetic-test-session' }),
}));
vi.mock('@/lib/api/http-client', () => ({ backendFetch: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`Redirect:${url}`); } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getServerSessionToken).mockResolvedValue('synthetic-test-session');
});

describe('Appointment workspace access', () => {
  it('offers doctors read-only scheduling destinations without a restricted reception link', () => {
    const paths = navigationForRole(StaffRole.DOCTOR).map(item => item.href);
    expect(paths).toEqual(expect.arrayContaining(['/appointments', '/doctor-schedules']));
    expect(paths).not.toContain('/reception');
  });

  it.each([StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN, StaffRole.RECEPTIONIST])('allows %s to reach reception', async role => {
    vi.mocked(backendFetch).mockResolvedValue({ data: { id: 'synthetic', email: 'staff@example.test', role }, error: null, status: 200 });
    render(await SprintGuard({ children: <p>Reception workspace</p>, managementOnly: true }));
    expect(screen.getByText('Reception workspace')).toBeInTheDocument();
    expect(navigationForRole(role).map(item => item.href)).toContain('/reception');
  });

  it('restricts doctors to appointment reading and denies reception', async () => {
    vi.mocked(backendFetch).mockResolvedValue({ data: { id: 'synthetic', email: 'doctor@example.test', role: StaffRole.DOCTOR }, error: null, status: 200 });
    const view = render(await SprintGuard({ children: <p>Appointment workspace</p> }));
    expect(screen.getByText('Appointment workspace')).toBeInTheDocument();
    view.unmount();
    render(await SprintGuard({ children: <p>Reception workspace</p>, managementOnly: true }));
    expect(screen.getByRole('alert')).toHaveTextContent('Access restricted');
    expect(screen.queryByText('Reception workspace')).not.toBeInTheDocument();
  });

  it('requires a verified backend role and never includes a queue destination', async () => {
    for (const role of Object.values(StaffRole)) {
      expect(navigationForRole(role).map(item => item.href)).not.toContain('/queue');
    }
    vi.mocked(backendFetch).mockResolvedValue({ data: { id: 'synthetic', email: 'staff@example.test', role: StaffRole.PHARMACIST }, error: null, status: 200 });
    render(await SprintGuard({ children: <p>Appointment workspace</p> }));
    expect(screen.getByRole('alert')).toHaveTextContent('Access restricted');
    expect(navigationForRole(StaffRole.PHARMACIST).some(item => item.scheduling)).toBe(false);
  });

  it('redirects missing and rejected sessions and fails closed during an auth outage', async () => {
    vi.mocked(getServerSessionToken).mockResolvedValue(null);
    await expect(SprintGuard({ children: <p>Appointment workspace</p> })).rejects.toThrow('Redirect:/login?reason=session_expired');
    expect(backendFetch).not.toHaveBeenCalled();
    vi.mocked(getServerSessionToken).mockResolvedValue('synthetic-stale-session');
    vi.mocked(backendFetch).mockResolvedValue({ data: null, error: null, status: 401 });
    await expect(SprintGuard({ children: <p>Appointment workspace</p> })).rejects.toThrow('Redirect:/login?reason=session_expired');
    vi.mocked(backendFetch).mockResolvedValue({ data: null, error: null, status: 503 });
    render(await SprintGuard({ children: <p>Appointment workspace</p> }));
    expect(screen.getByRole('alert')).toHaveTextContent('Session verification unavailable');
    expect(screen.queryByText('Appointment workspace')).not.toBeInTheDocument();
  });
});
