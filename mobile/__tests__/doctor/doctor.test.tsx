import { fireEvent, screen, waitFor } from '@testing-library/react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: jest.fn(() => true),
  Redirect: () => null,
}));

import { renderHook } from '@testing-library/react-native';
import { useIsFocused, useLocalSearchParams } from 'expo-router';

import { mockApi } from '@/api/mock';
import { getDb } from '@/api/mock/db';
import DoctorQueueScreen from '@/app/(doctor)/doctor/(tabs)/queue';
import DoctorAppointmentDetail from '@/app/(doctor)/doctor/appointments/[id]';
import DoctorAppointments from '@/app/(doctor)/doctor/appointments/index';
import { callNextBlockedMessage, rangeDates, todayStats } from '@/features/doctor/logic';
import { usePollingInterval } from '@/lib/hooks';
import type { DoctorQueue } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

beforeEach(async () => {
  setupMock();
  await signInAs('DOCTOR');
  jest.mocked(useIsFocused).mockReturnValue(true);
});

const emptyQueue: DoctorQueue = {
  date: '2026-12-10',
  entries: [],
  current: null,
  canCallNext: false,
  callNextBlockedReason: 'NONE_WAITING',
  updatedAt: '2026-12-10T01:30:00Z',
};

describe('D logic', () => {
  it('computes ranges in Colombo days', () => {
    expect(rangeDates('today', '2026-12-10')).toEqual({ from: '2026-12-10', to: '2026-12-10' });
    expect(rangeDates('tomorrow', '2026-12-10')).toEqual({ from: '2026-12-11', to: '2026-12-11' });
    expect(rangeDates('week', '2026-12-10')).toEqual({ from: '2026-12-10', to: '2026-12-13' });
  });

  it('explains why Call next is disabled, from server flags only', () => {
    expect(callNextBlockedMessage(emptyQueue)).toBe('No patients are waiting.');
    expect(callNextBlockedMessage({ ...emptyQueue, callNextBlockedReason: 'IN_CONSULTATION' })).toBe(
      'Complete or skip the current patient first.',
    );
    expect(callNextBlockedMessage({ ...emptyQueue, canCallNext: true, callNextBlockedReason: null })).toBeNull();
  });

  it('builds today stats', () => {
    expect(todayStats([], { ...emptyQueue, avgConsultMinutes: 12 })).toEqual({ appointments: 0, waiting: 0, completed: 0, avgConsult: 12 });
  });

  it('pauses polling when the screen loses focus', async () => {
    const { result, rerender } = await renderHook(() => usePollingInterval(10_000));
    expect(result.current).toBe(10_000);
    jest.mocked(useIsFocused).mockReturnValue(false);
    await rerender({});
    expect(result.current).toBe(false);
  });
});

describe('D2 appointments', () => {
  it('lists today and filters by patient name within the doctor’s own list', async () => {
    await renderWithProviders(<DoctorAppointments />);
    await waitFor(() => expect(screen.getByText('Nimali Senanayake')).toBeTruthy());
    await fireEvent.changeText(screen.getByLabelText('Search patient name'), 'nimali');
    await waitFor(() => expect(screen.queryByText('Kasun Perera')).toBeNull());
    expect(screen.getByText('Nimali Senanayake')).toBeTruthy();
  });

  it('shows only actions the backend allows', async () => {
    const list = await mockApi.doctor.listAppointments({ from: '2026-12-10', to: '2026-12-10' });
    const completed = list.find((a) => a.status === 'COMPLETED');
    if (!completed) throw new Error('seed');

    jest.mocked(useLocalSearchParams).mockReturnValue({ id: completed.id });
    await renderWithProviders(<DoctorAppointmentDetail />);
    await waitFor(() => expect(screen.getByText('No actions are available for this appointment.')).toBeTruthy());
    expect(screen.queryByTestId('action-complete')).toBeNull();
  });

  it('marks a checked-in patient as no show after confirmation', async () => {
    const list = await mockApi.doctor.listAppointments({ from: '2026-12-10', to: '2026-12-10' });
    const checkedIn = list.find((a) => a.status === 'CHECKED_IN');
    if (!checkedIn) throw new Error('seed');
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: checkedIn.id });
    await renderWithProviders(<DoctorAppointmentDetail />);
    await waitFor(() => expect(screen.getByTestId('action-complete')).toBeTruthy());
    expect(screen.getByTestId('action-no-show')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('action-no-show'));
    await fireEvent.press(screen.getByTestId('confirm-sheet-confirm'));
    await waitFor(() => expect(screen.getByText('Appointment updated.')).toBeTruthy());
    expect(getDb().appointments.find((a) => a.id === checkedIn.id)?.status).toBe('NO_SHOW');
  });
});

describe('D3 queue', () => {
  it('calls next, then disables Call next while a patient is current', async () => {
    await renderWithProviders(<DoctorQueueScreen />);
    await waitFor(() => expect(screen.getByTestId('call-next')).toBeTruthy());
    expect(screen.queryByTestId('call-next-reason')).toBeNull();
    await fireEvent.press(screen.getByTestId('call-next'));
    await waitFor(() => expect(screen.getByTestId('current-patient')).toBeTruthy());
    expect(screen.getByText('Patient called.')).toBeTruthy();
    expect(screen.getByTestId('call-next-reason')).toHaveTextContent('Complete or skip the current patient first.');
    expect(screen.getByTestId('call-next')).toBeDisabled();
    expect(screen.getByTestId('queue-start')).toBeTruthy();
    expect(screen.getByTestId('queue-skip')).toBeTruthy();
  });

  it('handles 409 when another device already called the next patient', async () => {
    await renderWithProviders(<DoctorQueueScreen />);
    await waitFor(() => expect(screen.getByTestId('call-next')).toBeTruthy());
    // The receptionist/web calls next before the phone does.
    await mockApi.queue.callNext();
    await fireEvent.press(screen.getByTestId('call-next'));
    await waitFor(() => expect(screen.getByText('The queue changed on another device. Showing the latest.')).toBeTruthy());
    await waitFor(() => expect(screen.getByTestId('current-patient')).toBeTruthy());
  });

  it('completes the current patient via start → complete', async () => {
    await mockApi.queue.callNext();
    await renderWithProviders(<DoctorQueueScreen />);
    await waitFor(() => expect(screen.getByTestId('queue-start')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('queue-start'));
    await waitFor(() => expect(screen.getByTestId('queue-complete')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('queue-complete'));
    await waitFor(() => expect(screen.queryByTestId('current-patient')).toBeNull());
    expect(screen.getByTestId('call-next')).not.toBeDisabled();
  });
});
