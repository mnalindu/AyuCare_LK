import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { ToastProvider } from '@/components/ui/toast';
import { SprintAccessProvider } from '@/components/layout/sprint-access';
import { StaffRole } from '@/types/auth';
import { AppointmentForm } from '@/features/appointments/components/appointment-form';
import { AppointmentManagement } from '@/features/appointments/components/appointment-management';
import { AppointmentDetails } from '@/features/appointments/components/appointment-details';
import { AppointmentDetailsCard } from '@/features/appointments/components/appointment-details-card';
import { appointmentSummary } from '@/features/appointments/components/appointment-summary-cards';
import { createAppointment, getAppointmentById, getAppointments } from '@/features/appointments/services/mock-service';
import { appointmentStore } from '@/lib/demo/appointments';
import { clinicToday, addDays } from '@/lib/demo/dates';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
function mount(element: React.ReactNode, role = StaffRole.RECEPTIONIST) { return render(<ToastProvider><SprintAccessProvider role={role}>{element}</SprintAccessProvider></ToastProvider>); }
function nextDay() { let date = addDays(clinicToday(), 1); while (new Date(`${date}T12:00:00Z`).getUTCDay() === 0) date = addDays(date, 1); return date; }
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-15T00:30:00Z')); localStorage.clear(); push.mockClear(); });
afterEach(() => vi.useRealTimers());

describe('Appointment frontend workflows', () => {
  it('validates missing booking fields', async () => {
    mount(<AppointmentForm />);
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByText('Select a patient.')).toBeInTheDocument();
    expect(screen.getByText('Select a doctor.')).toBeInTheDocument();
    expect(screen.getByText(/reason of at least 3/)).toBeInTheDocument();
  });
  it('books through the form and prevents rapid duplicate submissions', async () => {
    mount(<AppointmentForm initialDate={nextDay()} />);
    fireEvent.change(await screen.findByLabelText(/Patient \*/i), { target: { value: 'DEMO-PT-011' } });
    fireEvent.change(screen.getByLabelText(/Doctor \*/i), { target: { value: 'DEMO-DR-01' } });
    fireEvent.click(await screen.findByRole('radio', { name: /08:00 available/ }));
    fireEvent.change(screen.getByLabelText(/Reason or notes/), { target: { value: 'Synthetic form test' } });
    const submit = screen.getByRole('button', { name: 'Confirm booking' }); fireEvent.click(submit); fireEvent.click(submit);
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    expect(await getAppointments({ search: 'Demo Patient 11' })).toHaveLength(1);
    expect(screen.getByText('Appointment booked')).toBeInTheDocument();
  });
  it('searches, filters and clears the appointment table', async () => {
    mount(<AppointmentManagement />);
    await screen.findByRole('table');
    fireEvent.change(screen.getByLabelText('Search appointments'), { target: { value: 'Demo Patient 01' } });
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'CANCELLED' } });
    expect(screen.getByText(/No results/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
  it('renders invalid references and preserves read-only doctor access', async () => {
    const view = mount(<AppointmentDetails appointmentId="missing" />);
    expect(await screen.findByText('Appointment not found')).toBeInTheDocument();
    view.unmount(); await act(async () => { mount(<AppointmentForm />, StaffRole.DOCTOR); });
    expect(screen.getByRole('alert')).toHaveTextContent('cannot create bookings');
    expect(screen.queryByRole('button', { name: 'Confirm booking' })).not.toBeInTheDocument();
  });
  it('returns to the first page when appointment filters change', async () => {
    mount(<AppointmentManagement />);
    await screen.findByRole('table');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('status')).toHaveTextContent('Page 2 of 2');
    fireEvent.change(screen.getByLabelText('Search appointments'), { target: { value: 'Demo Patient' } });
    expect(screen.getByRole('status')).toHaveTextContent('Page 1 of 2');
  });
  it('confirms a pending appointment through details', async () => {
    mount(<AppointmentDetails appointmentId="DEMO-APT-006" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm appointment' }));
    await waitFor(async () => expect((await getAppointmentById('DEMO-APT-006'))?.appointmentStatus).toBe('CONFIRMED'));
    expect(await screen.findByText('Appointment confirmed')).toBeInTheDocument();
  });
  it('reschedules and cancels through accessible dialogs', async () => {
    const a = await createAppointment({ patientId: 'DEMO-PT-011', doctorId: 'DEMO-DR-01', appointmentDate: nextDay(), appointmentTime: '08:00', consultationType: 'General consultation', reason: 'Synthetic dialog visit' });
    mount(<AppointmentDetails appointmentId={a.appointmentId} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reschedule' }));
    const dialog = await screen.findByRole('dialog', { name: 'Reschedule appointment' });
    fireEvent.click(await within(dialog).findByRole('radio', { name: /08:30 available/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm reschedule' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await getAppointmentById(a.appointmentId))?.appointmentTime).toBe('08:30');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel appointment' }));
    const cancel = screen.getByRole('dialog', { name: 'Cancel appointment' });
    fireEvent.change(within(cancel).getByLabelText(/Cancellation reason/), { target: { value: 'Synthetic cancellation test' } });
    fireEvent.click(within(cancel).getByRole('button', { name: 'Cancel appointment' }));
    await waitFor(async () => expect((await getAppointmentById(a.appointmentId))?.appointmentStatus).toBe('CANCELLED'));
    expect(await screen.findByText('Appointment cancelled')).toBeInTheDocument();
  });
  it('shows storage errors and retries without fabricating an HTTP fallback', async () => {
    localStorage.setItem(appointmentStore.key, 'broken'); mount(<AppointmentManagement />);
    expect(await screen.findByRole('alert')).toHaveTextContent('invalid');
    localStorage.removeItem(appointmentStore.key); fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
  it('updates dashboard totals and renders patient/doctor/audit information', async () => {
    const before = appointmentSummary(await getAppointments(), nextDay());
    const a = await createAppointment({ patientId: 'DEMO-PT-012', doctorId: 'DEMO-DR-01', appointmentDate: nextDay(), appointmentTime: '08:00', consultationType: 'Routine review', reason: 'Synthetic summary visit' });
    expect(appointmentSummary(await getAppointments(), nextDay()).pending).toBe(before.pending + 1);
    render(<AppointmentDetailsCard appointment={a} />);
    expect(screen.getByText(/Age 53/)).toBeInTheDocument();
    expect(screen.getByText(/Room 01/)).toBeInTheDocument();
    expect(screen.getByText('Created')).toBeInTheDocument();
  });
});
