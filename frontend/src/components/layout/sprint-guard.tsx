import React from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { backendFetch } from '@/lib/api/http-client';
import { getBackendAuthHeaders, getServerSessionToken } from '@/lib/auth/session-contract';
import { StaffRole, type StaffUser } from '@/types/auth';
import { SprintAccessProvider } from './sprint-access';

/** New frontend routes verify identity with auth/me; display cookies grant no access. */
export async function SprintGuard({ children, managementOnly = false }: { children: React.ReactNode; managementOnly?: boolean }) {
  if (!await getServerSessionToken()) redirect('/login?reason=session_expired');
  const { data, status } = await backendFetch<StaffUser>('auth/me', { headers: await getBackendAuthHeaders() });
  if (status === 401) redirect('/login?reason=session_expired');
  if (!data) return <div role="alert" className="rounded-xl border border-border-subtle bg-white p-8"><h1 className="text-xl font-bold">Session verification unavailable</h1><p className="my-3 text-sm text-text-muted">The authentication service could not verify your session. Start the existing backend and retry.</p><a className="text-teal-700 underline" href="">Retry session verification</a></div>;
  const allowed = [StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN, StaffRole.RECEPTIONIST, ...managementOnly ? [] : [StaffRole.DOCTOR]];
  if (!allowed.includes(data.role)) return <div role="alert" className="rounded-xl border border-border-subtle bg-white p-8"><h1 className="text-xl font-bold">Access restricted</h1><p className="my-3 text-sm text-text-muted">Your staff role cannot access this workspace.</p><Link href="/dashboard" className="text-teal-700 underline">Return to dashboard</Link></div>;
  return <SprintAccessProvider role={data.role}>{children}</SprintAccessProvider>;
}
