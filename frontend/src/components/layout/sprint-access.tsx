'use client';
import React, { createContext, useContext } from 'react';
import { StaffRole } from '@/types/auth';
const RoleContext = createContext<StaffRole | null>(null);
export const canManageScheduling = (role: StaffRole | null) => role === StaffRole.SUPER_ADMIN || role === StaffRole.CLINIC_ADMIN || role === StaffRole.RECEPTIONIST;
export function SprintAccessProvider({ role, children }: { role: StaffRole; children: React.ReactNode }) { return <RoleContext.Provider value={role}>{children}</RoleContext.Provider>; }
export const useSchedulingRole = () => useContext(RoleContext);
