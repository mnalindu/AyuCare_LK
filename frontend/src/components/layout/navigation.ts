import { LayoutDashboard, Users, CalendarDays, CalendarClock, Contact, ListOrdered } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { StaffRole } from '@/types/auth';
export interface NavItem { label: string; href: string; icon: LucideIcon; badge?: string; scheduling?: boolean; managementOnly?: boolean; doctorOnly?: boolean }
export const workspaceNavigation: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Patients', href: '/patients', icon: Users },
  { label: 'Reception', href: '/reception', icon: Contact, scheduling: true, managementOnly: true },
  { label: 'Appointments', href: '/appointments', icon: CalendarDays, scheduling: true },
  { label: 'Doctor schedules', href: '/doctor-schedules', icon: CalendarClock, scheduling: true },
  { label: 'Queue management', href: '/queue', icon: ListOrdered, scheduling: true },
  { label: 'Doctor dashboard', href: '/doctor', icon: Contact, doctorOnly: true },
];
export function navigationForRole(role?: StaffRole | null) {
  return workspaceNavigation.filter(item => (!item.scheduling || ['SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST', 'DOCTOR'].includes(role ?? '')) && (!item.managementOnly || ['SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST'].includes(role ?? '')) && (!item.doctorOnly || role === 'DOCTOR'));
}
