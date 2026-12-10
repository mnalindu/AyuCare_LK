import { fireEvent, screen, waitFor } from '@testing-library/react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: () => null,
}));

import { useLocalSearchParams } from 'expo-router';

import { mockApi } from '@/api/mock';
import AppointmentsScreen from '@/app/(patient)/(tabs)/appointments';
import AppointmentDetail from '@/app/(patient)/appointment/[id]';
import { bookingDraft } from '@/features/patient/bookingDraft';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

beforeEach(async () => {
  setupMock();
  await signInAs('PATIENT');
});

describe('P3 appointments list', () => {
  it('filters by Upcoming / Past / Cancelled', async () => {
    await renderWithProviders(<AppointmentsScreen />);
    await waitFor(() => expect(screen.getAllByText(/Dr /).length).toBeGreaterThan(0));
    expect(screen.queryByText('Cancelled', { exact: true })).toBeTruthy(); // the tab label

    await fireEvent.press(screen.getByRole('tab', { name: 'Cancelled' }));
    await waitFor(() => expect(screen.getByText('Dr Suresh Kumar')).toBeTruthy());

    await fireEvent.press(screen.getByRole('tab', { name: 'Past' }));
    await waitFor(() => expect(screen.getByText('Dr Ruwan Jayasinghe')).toBeTruthy());
    expect(screen.queryByText('Dr Suresh Kumar')).toBeNull();
  });
});

describe('P3 cancel flow', () => {
  async function openChangeable() {
    const upcoming = await mockApi.patient.listAppointments('upcoming');
    const a = upcoming.find((x) => x.canCancel);
    if (!a) throw new Error('seed');
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: a.id });
    await renderWithProviders(<AppointmentDetail />);
    await waitFor(() => expect(screen.getByTestId('cancel-appointment')).toBeTruthy());
    return a;
  }

  it('cancels after confirmation, once even on double tap, and shows a toast', async () => {
    const spy = jest.spyOn(mockApi.patient, 'cancelAppointment');
    await openChangeable();
    await fireEvent.press(screen.getByTestId('cancel-appointment'));
    const confirm = screen.getByTestId('confirm-sheet-confirm');
    await fireEvent.press(confirm);
    await fireEvent.press(confirm);
    await waitFor(() => expect(screen.getByTestId('toast')).toBeTruthy());
    expect(screen.getByText('Appointment cancelled.')).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByTestId('cancel-appointment')).toBeNull());
    spy.mockRestore();
  });

  it('shows the server message when cancelling fails', async () => {
    const a = await openChangeable();
    await mockApi.patient.cancelAppointment(a.id); // changed elsewhere (e.g. on the web)
    await fireEvent.press(screen.getByTestId('cancel-appointment'));
    await fireEvent.press(screen.getByTestId('confirm-sheet-confirm'));
    await waitFor(() => expect(screen.getByText(/can no longer be cancelled/)).toBeTruthy());
  });

  it('starts reschedule mode with the same doctor', async () => {
    const a = await openChangeable();
    await fireEvent.press(screen.getByRole('button', { name: 'Reschedule' }));
    expect(bookingDraft.get()).toMatchObject({ mode: 'reschedule', appointmentId: a.id, doctor: a.doctor });
  });
});
