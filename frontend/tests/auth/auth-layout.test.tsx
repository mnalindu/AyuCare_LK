import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AuthLayout from '@/app/(auth)/layout';
import { getServerSessionToken } from '@/lib/auth/session-contract';
import { backendFetch } from '@/lib/api/http-client';
import { StaffRole } from '@/types/auth';
vi.mock('@/lib/auth/session-contract', () => ({ getServerSessionToken: vi.fn(), getBackendAuthHeaders: vi.fn().mockResolvedValue({ Authorization: 'Bearer synthetic-test-session' }) }));
vi.mock('@/lib/api/http-client', () => ({ backendFetch: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`Redirect:${url}`); } }));
beforeEach(() => { vi.clearAllMocks(); });
describe('Login layout session recovery', () => {
  it('renders login without a session', async () => {
    vi.mocked(getServerSessionToken).mockResolvedValue(null);
    render(await AuthLayout({ children: <p>Staff sign-in form</p> }));
    expect(screen.getByText('Staff sign-in form')).toBeInTheDocument();
  });
  it('redirects only a backend-verified active session to the dashboard', async () => {
    vi.mocked(getServerSessionToken).mockResolvedValue('synthetic-test-session');
    vi.mocked(backendFetch).mockResolvedValue({ data: { id: 'synthetic', email: 'staff@example.test', role: StaffRole.RECEPTIONIST }, error: null, status: 200 });
    await expect(AuthLayout({ children: <p>Staff sign-in form</p> })).rejects.toThrow('Redirect:/dashboard');
  });
  it('allows login after backend rejection instead of redirecting back into a protected-route loop', async () => {
    vi.mocked(getServerSessionToken).mockResolvedValue('synthetic-stale-session');
    vi.mocked(backendFetch).mockResolvedValue({ data: null, error: null, status: 401 });
    render(await AuthLayout({ children: <p>Staff sign-in form</p> }));
    expect(screen.getByText('Staff sign-in form')).toBeInTheDocument();
  });
});
