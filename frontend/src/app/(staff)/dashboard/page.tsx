import { StaffRole } from '@/types/auth';
import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  getServerSessionUser,
  getBackendAuthHeaders,
} from '@/lib/auth/session-contract';
import { backendFetch } from '@/lib/api/http-client';
import { DashboardWelcome } from '@/features/dashboard/components/dashboard-welcome';
import { DashboardQuickActions } from '@/features/dashboard/components/dashboard-quick-actions';
import type { PatientListResponse } from '@/types/patient';

export const metadata: Metadata = {
  title: 'Staff Dashboard | AyuCare LK',
  description: 'AyuCare LK Primary Care Practice & Dispensary Management Workspace',
};

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getServerSessionUser();

  // If unauthenticated, redirect to staff login
  if (!user) {
    redirect('/login?reason=session_expired');
  }

  if (user.role === StaffRole.RECEPTIONIST) redirect('/reception');
  if (user.role === StaffRole.DOCTOR) redirect('/doctor');

  // Attempt to fetch real patient count from backend (Zero fabricated metrics!)
  let totalPatients: number | null = null;
  try {
    const authHeaders = await getBackendAuthHeaders();
    const { data } = await backendFetch<PatientListResponse>('patients?limit=1', {
      method: 'GET',
      headers: authHeaders,
    });
    if (data && typeof data.total === 'number') {
      totalPatients = data.total;
    }
  } catch {
    // If backend is unintegrated or unreachable, leave as null
    totalPatients = null;
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8 pb-12">
      {/* 1. Identity & Operational Banner */}
      <DashboardWelcome user={user} />

      {/* 2. Core Task Action Bento Grid */}
      <DashboardQuickActions user={user} totalPatients={totalPatients} />

    </div>
  );
}

