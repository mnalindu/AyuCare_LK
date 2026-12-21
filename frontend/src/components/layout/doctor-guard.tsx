import React from 'react';
import { redirect } from 'next/navigation';
import { backendFetch } from '@/lib/api/http-client';
import { getBackendAuthHeaders, getServerSessionToken } from '@/lib/auth/session-contract';
import type { StaffUser } from '@/types/auth';

export async function DoctorGuard({ children }: { children: React.ReactNode }) {
  if (!await getServerSessionToken()) redirect('/login?reason=session_expired');
  const { data, status } = await backendFetch<StaffUser>('auth/me', { headers: await getBackendAuthHeaders() });
  if (status === 401) redirect('/login?reason=session_expired');
  if (!data || data.role !== 'DOCTOR') return <div role="alert" className="rounded-xl border bg-white p-6">Assigned doctor access required.</div>;
  return <>{children}</>;
}
