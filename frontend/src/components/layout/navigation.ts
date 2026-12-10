import { LayoutDashboard, Users, ListOrdered } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { StaffRole } from '@/types/auth';
export interface NavItem { label: string; href: string; icon: LucideIcon; badge?: string; scheduling?: boolean }
export const workspaceNavigation: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Queue management', href: '/queue', icon: ListOrdered, scheduling: true },
  { label: 'Patients', href: '/patients', icon: Users },
];
export function navigationForRole(role?: StaffRole | null) {
  return workspaceNavigation.filter(item => !item.scheduling || ['SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST', 'DOCTOR'].includes(role ?? ''));
}
