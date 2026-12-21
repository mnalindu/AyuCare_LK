import React from 'react';
import { SummaryCards } from '@/components/ui/workspace';
import { clinicToday } from '@/lib/demo/dates';
import type { Appointment } from '../types';
export function appointmentSummary(records: Appointment[], date = clinicToday()) {
  const today = records.filter(a => a.appointmentDate === date);
  return { total: today.length, confirmed: today.filter(a => a.appointmentStatus === 'CONFIRMED').length, pending: today.filter(a => a.appointmentStatus === 'PENDING').length, completed: today.filter(a => a.appointmentStatus === 'COMPLETED').length, cancelled: today.filter(a => a.appointmentStatus === 'CANCELLED').length };
}
export function AppointmentSummaryCards({ appointments }: { appointments: Appointment[] }) {
  const summary = appointmentSummary(appointments);
  return <SummaryCards items={[{ label: "Today's appointments", value: summary.total }, { label: 'Confirmed', value: summary.confirmed }, { label: 'Pending', value: summary.pending }, { label: 'Completed', value: summary.completed }, { label: 'Cancelled', value: summary.cancelled }]} />;
}
