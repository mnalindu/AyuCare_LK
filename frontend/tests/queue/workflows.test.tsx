import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ToastProvider } from '@/components/ui/toast';
import { SprintAccessProvider } from '@/components/layout/sprint-access';
import { StaffShell } from '@/components/layout/staff-shell';
import { StaffRole } from '@/types/auth';
import { PatientCheckInForm } from '@/features/queue/components/patient-check-in-form';
import { QueueDashboard } from '@/features/queue/components/queue-dashboard';
import { WaitingRoomDisplay } from '@/features/queue/components/waiting-room-display';
import { callNextPatient, getQueue, getQueueEntry, getWaitingRoomDisplay, queueStore, updateQueueStatus } from '@/features/queue/services/mock-service';
import { clinicToday, addDays } from '@/lib/demo/dates';
vi.mock('next/navigation', () => ({ usePathname: () => '/queue/waiting-room', useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
function mount(element: React.ReactNode, role = StaffRole.RECEPTIONIST) { return render(<ToastProvider><SprintAccessProvider role={role}>{element}</SprintAccessProvider></ToastProvider>); }
beforeEach(() => {
  localStorage.clear();
  // Freeze only the calendar; Testing Library and refresh timers stay real.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-10T02:00:00Z'));
});
afterEach(() => vi.useRealTimers());
describe('Queue frontend workflows', () => {
  it('finds eligible appointments and checks in once with a demo queue number', async () => {
    mount(<PatientCheckInForm />);
    fireEvent.change(screen.getByLabelText('Search patient or appointment'), { target: { value: 'Patient 04' } });
    fireEvent.click(await screen.findByRole('radio', { name: /Demo Patient 04/ }));
    const button = screen.getByRole('button', { name: 'Confirm check-in' }); fireEvent.click(button); fireEvent.click(button);
    expect(await screen.findByText('A-004')).toBeInTheDocument();
    expect(await getQueue()).toHaveLength(4);
    expect(await screen.findByText(/Estimated wait:/)).toBeInTheDocument();
  });
  it('searches, filters and clears the queue list', async () => {
    mount(<QueueDashboard />); await screen.findByRole('table');
    fireEvent.change(screen.getByLabelText('Search queue'), { target: { value: 'A-001' } });
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('Queue status'), { target: { value: 'COMPLETED' } });
    expect(screen.getByText(/No results/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' })); expect(await screen.findByRole('table')).toBeInTheDocument();
  });
  it('calls next, starts and completes consultation through confirmed actions', async () => {
    mount(<QueueDashboard />); fireEvent.click(await screen.findByRole('button', { name: 'Call next patient' }));
    expect(await screen.findByText('Calling A-001')).toBeInTheDocument();
    const card = screen.getByRole('heading', { name: 'Now serving' }).closest('section')!;
    fireEvent.click(within(card).getByRole('button', { name: 'Start consultation' }));
    let dialog = screen.getByRole('dialog', { name: 'Start consultation' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm start consultation' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await getQueueEntry('DEMO-Q-1'))?.queueStatus).toBe('IN_CONSULTATION');
    fireEvent.click(within(card).getByRole('button', { name: 'Complete consultation' }));
    dialog = screen.getByRole('dialog', { name: 'Complete consultation' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm complete consultation' }));
    await waitFor(async () => expect((await getQueueEntry('DEMO-Q-1'))?.queueStatus).toBe('COMPLETED'));
    expect(await screen.findByText('33%')).toBeInTheDocument();
  });
  it('shows historical queues as read-only', async () => {
    mount(<QueueDashboard />); await screen.findByRole('table');
    fireEvent.change(screen.getByLabelText('Queue date'), { target: { value: addDays(clinicToday(), -1) } });
    expect(await screen.findByText(/Historical queue view/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Call next patient' })).not.toBeInTheDocument();
  });
  it('keeps doctors read-only in queue management', async () => {
    mount(<QueueDashboard />, StaffRole.DOCTOR); await screen.findByRole('table');
    expect(screen.queryByRole('button', { name: 'Call next patient' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Patient check-in' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel queue entry' })).not.toBeInTheDocument();
  });
  it('lets read-only users focus the scrollable patient queue from the keyboard', async () => {
    mount(<QueueDashboard />, StaffRole.DOCTOR);
    await screen.findByRole('table');
    const region = screen.getByRole('region', { name: 'Patient queue table' });
    expect(region).toHaveAttribute('tabindex', '0');
    region.focus();
    expect(region).toHaveFocus();
    expect(within(region).getByRole('table', { name: 'Synthetic patient queue' })).toBeInTheDocument();
  });
  it('updates the waiting room without exposing patient identity or contact details', async () => {
    mount(<WaitingRoomDisplay />); await screen.findByText('Coming up next');
    await act(async () => { await callNextPatient('DEMO-DR-01'); });
    expect(await screen.findByText('A-001')).toBeInTheDocument();
    expect(screen.getByText(/Please proceed to/)).toBeInTheDocument();
    expect(screen.queryByText(/Demo Patient/)).not.toBeInTheDocument();
    const payload = JSON.stringify(await getWaitingRoomDisplay());
    expect(payload).not.toMatch(/patientId|patientName|appointmentId|checkedInAt|@|reason|Demo Patient/);
  });
  it('hides staff profile and navigation chrome on the protected display surface', () => {
    render(<StaffShell user={{ id: 'synthetic-staff', email: 'synthetic.staff@example.test', role: StaffRole.RECEPTIONIST }}><p>Public queue display</p></StaffShell>);
    expect(screen.getByText('Public queue display')).toBeInTheDocument();
    expect(screen.queryByText('synthetic.staff@example.test')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign Out' })).not.toBeInTheDocument();
  });
  it('surfaces storage errors and allows explicit retry', async () => {
    localStorage.setItem(queueStore.key, 'broken'); mount(<QueueDashboard />);
    expect(await screen.findByRole('alert')).toHaveTextContent('invalid');
    localStorage.removeItem(queueStore.key); fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
  it('shows an empty Sunday dashboard and prevents calling an empty queue', async () => {
    vi.setSystemTime(new Date('2026-12-13T02:00:00Z'));
    mount(<QueueDashboard />);
    expect(await screen.findByText(/No results/)).toBeInTheDocument();
    expect(await getQueue()).toEqual([]);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Call next patient' })).toBeDisabled();
    await expect(callNextPatient('DEMO-DR-01')).rejects.toThrow('No waiting patients for this doctor.');
  });
  it('offers no appointment check-in on a closed Sunday', async () => {
    vi.setSystemTime(new Date('2026-12-13T02:00:00Z'));
    mount(<PatientCheckInForm />);
    expect(await screen.findByText(/No results/)).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm check-in' })).toBeDisabled();
  });
  it('renders the empty Sunday waiting room without patient details', async () => {
    vi.setSystemTime(new Date('2026-12-13T02:00:00Z'));
    mount(<WaitingRoomDisplay />);
    expect(await screen.findByText('No waiting queue numbers.')).toBeInTheDocument();
    expect(screen.getByText(/Your queue number will appear here when called/)).toBeInTheDocument();
    expect(await getWaitingRoomDisplay()).toMatchObject({ date: '2026-12-13', current: [], upcoming: [], waiting: 0, completed: 0, progress: 0 });
    expect(screen.queryByText(/Demo Patient/)).not.toBeInTheDocument();
  });
  it('updates the waiting room when another tab changes stored queue data', async () => {
    mount(<WaitingRoomDisplay />);
    await screen.findByText('Coming up next');
    const entries = await getQueue();
    // A different tab writes storage without this document's demo-change event.
    localStorage.setItem(queueStore.key, JSON.stringify(entries.map(q => q.queueEntryId === 'DEMO-Q-1' ? { ...q, queueStatus: 'CALLED' } : q)));
    fireEvent(window, new StorageEvent('storage', { key: queueStore.key }));
    expect(await screen.findByText(/Please proceed to/)).toBeInTheDocument();
    const current = screen.getByRole('heading', { name: 'Now serving' }).closest('section')!;
    expect(within(current).getByText('A-001')).toBeInTheDocument();
    expect(screen.queryByText(/Demo Patient/)).not.toBeInTheDocument();
  });
  it('recovers a refresh error after saved data is repaired in another tab', async () => {
    mount(<QueueDashboard />);
    await screen.findByRole('table');
    const saved = localStorage.getItem(queueStore.key)!;
    localStorage.setItem(queueStore.key, 'broken');
    fireEvent(window, new StorageEvent('storage', { key: queueStore.key }));
    expect(await screen.findByRole('alert')).toHaveTextContent('invalid');
    localStorage.setItem(queueStore.key, saved);
    fireEvent(window, new StorageEvent('storage', { key: queueStore.key }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(await getQueue()).toHaveLength(3);
  });
  it('calls each selected doctor once even when call-next is clicked repeatedly', async () => {
    mount(<QueueDashboard />);
    await screen.findByRole('table');
    const button = screen.getByRole('button', { name: 'Call next patient' });
    fireEvent.click(button); fireEvent.click(button);
    expect(await screen.findByText('Calling A-001')).toBeInTheDocument();
    expect(button).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Serving doctor'), { target: { value: 'DEMO-DR-02' } });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button); fireEvent.click(button);
    expect(await screen.findByText('Calling A-002')).toBeInTheDocument();
    expect((await getQueue()).filter(q => q.queueStatus === 'CALLED').map(q => q.queueNumber)).toEqual(['A-001', 'A-002']);
    expect((await getQueueEntry('DEMO-Q-3'))?.queueStatus).toBe('WAITING');
  });
  it('shows persisted historical rows without mutation controls', async () => {
    await getQueue();
    vi.setSystemTime(new Date('2026-12-11T02:00:00Z'));
    mount(<QueueDashboard />);
    await screen.findByText(/No results/);
    fireEvent.change(screen.getByLabelText('Queue date'), { target: { value: '2026-12-10' } });
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(table).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Call next patient' })).not.toBeInTheDocument();
    await expect(updateQueueStatus('DEMO-Q-1', 'SKIPPED')).rejects.toThrow(/Historical queue/);
  });
});
