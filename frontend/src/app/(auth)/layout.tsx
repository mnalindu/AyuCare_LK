import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSessionToken, getBackendAuthHeaders } from '@/lib/auth/session-contract';
import { backendFetch } from '@/lib/api/http-client';
import type { StaffUser } from '@/types/auth';

export const dynamic = 'force-dynamic';

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = await getServerSessionToken();

  // A stale cookie must not send login back into a protected-route redirect loop.
  if (token) {
    const { data, status } = await backendFetch<StaffUser>('auth/me', { headers: await getBackendAuthHeaders() });
    if (data && status === 200) redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-bg-canvas flex flex-col justify-center items-center">
      {children}
    </div>
  );
}

