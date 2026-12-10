import { renderHook, screen, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: () => null,
}));

import QueueScreen from '@/app/(patient)/(tabs)/queue';
import { aheadLabel, useCalledHaptic, waitLabel } from '@/features/patient/queue';
import type { PatientQueue } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const base: PatientQueue = {
  appointmentId: 'apt-1',
  doctorName: 'Anjali Perera',
  queueNumber: 'A-06',
  status: 'WAITING',
  patientsAhead: 2,
  estimatedWaitMinutes: 30,
  progress: 0.3,
  updatedAt: '2026-12-10T01:30:00Z',
};

describe('P5 labels', () => {
  it('renders position and rounded wait', () => {
    expect(aheadLabel(0)).toBe('You are next');
    expect(aheadLabel(1)).toBe('1 patient ahead');
    expect(aheadLabel(3)).toBe('3 patients ahead');
    expect(waitLabel(22)).toBe('About 20 min');
    expect(waitLabel(null)).toBeNull();
  });
});

describe('P5 called haptic', () => {
  it('fires once when the status becomes CALLED, not on every poll', async () => {
    const notify = jest.mocked(Haptics.notificationAsync);
    notify.mockClear();
    const { rerender } = await renderHook((q: PatientQueue) => useCalledHaptic(q), { initialProps: base });
    expect(notify).not.toHaveBeenCalled();
    await rerender({ ...base, status: 'CALLED', patientsAhead: 0 });
    await rerender({ ...base, status: 'CALLED', patientsAhead: 0, updatedAt: 'later' });
    await rerender({ ...base, status: 'CALLED', patientsAhead: 0, updatedAt: 'even later' });
    expect(notify).toHaveBeenCalledTimes(1);
  });
});

describe('P5 queue screen', () => {
  beforeEach(async () => {
    setupMock();
    await signInAs('PATIENT');
  });

  it('shows the patient’s number, position and estimate only', async () => {
    await renderWithProviders(<QueueScreen />);
    await waitFor(() => expect(screen.getByTestId('queue-number')).toBeTruthy());
    expect(screen.getByText('A-06')).toBeTruthy();
    expect(screen.getByTestId('queue-ahead')).toHaveTextContent('2 patients ahead');
    expect(screen.getByTestId('queue-wait')).toHaveTextContent('About 30 min');
    expect(screen.getByText('This is an estimate and may change.')).toBeTruthy();
    expect(screen.queryByText(/Kasun|Tharindu|Dilshan/)).toBeNull();
  });
});
