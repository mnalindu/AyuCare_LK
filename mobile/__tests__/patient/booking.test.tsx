import { fireEvent, screen, waitFor } from '@testing-library/react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return <Text>{`redirect:${href}`}</Text>;
  },
}));

import { router } from 'expo-router';

import { mockApi } from '@/api/mock';
import { getDb } from '@/api/mock/db';
import Reason from '@/app/(patient)/book/reason';
import Review from '@/app/(patient)/book/review';
import ChooseTime from '@/app/(patient)/book/time';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { stepInfo } from '@/features/patient/BookingStep';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const DOCTOR = { id: 'doc-6', fullName: 'Chaminda Wijesekara', specialty: 'ENT' };
const DATE = '2026-12-11'; // Friday, doc-6 works

beforeEach(async () => {
  setupMock();
  await signInAs('PATIENT');
  bookingDraft.startBooking();
  jest.mocked(router.push).mockClear();
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.dismissTo).mockClear();
});

describe('P4 booking draft', () => {
  it('keeps choices across steps and clears dependent ones', () => {
    bookingDraft.setDoctor(DOCTOR);
    bookingDraft.setDate(DATE);
    bookingDraft.setTime('08:30');
    bookingDraft.setReason('Ear pain');
    expect(bookingDraft.get()).toMatchObject({ doctor: DOCTOR, date: DATE, time: '08:30', reason: 'Ear pain' });
    bookingDraft.setDate('2026-12-12');
    expect(bookingDraft.get().time).toBeNull();
    bookingDraft.setDoctor({ ...DOCTOR, id: 'doc-1' });
    expect(bookingDraft.get().date).toBeNull();
    bookingDraft.reset();
    expect(bookingDraft.get().doctor).toBeNull();
  });

  it('counts steps for booking and rescheduling', () => {
    expect(stepInfo('book', 'reason')).toEqual({ step: 4, total: 5 });
    expect(stepInfo('reschedule', 'review')).toEqual({ step: 3, total: 3 });
  });

  it('redirects a step when earlier choices are missing', async () => {
    await renderWithProviders(<Reason />);
    expect(screen.getByText('redirect:/book')).toBeTruthy();
  });
});

describe('P4 time and review', () => {
  it('only lets the patient continue with a free slot', async () => {
    bookingDraft.setDoctor(DOCTOR);
    bookingDraft.setDate(DATE);
    await renderWithProviders(<ChooseTime />);
    await waitFor(() => expect(screen.getByTestId('slot-08:00')).toBeTruthy());
    const free = (await mockApi.patient.getSlots(DOCTOR.id, DATE)).find((s) => s.available);
    if (!free) throw new Error('seed');
    await fireEvent.press(screen.getByTestId(`slot-${free.time}`));
    expect(bookingDraft.get().time).toBe(free.time);
    await fireEvent.press(screen.getByTestId('time-continue'));
    expect(router.push).toHaveBeenCalledWith('/book/reason');
  });

  it('books and goes to the success screen', async () => {
    const free = (await mockApi.patient.getSlots(DOCTOR.id, DATE)).find((s) => s.available);
    if (!free) throw new Error('seed');
    bookingDraft.setDoctor(DOCTOR);
    bookingDraft.setDate(DATE);
    bookingDraft.setTime(free.time);
    await renderWithProviders(<Review />);
    await fireEvent.press(screen.getByTestId('confirm-booking'));
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    const created = getDb().appointments.find((a) => a.patientId === 'pat-1' && a.doctorId === DOCTOR.id && a.date === DATE);
    expect(created?.time).toBe(free.time);
  });

  it('returns to the time step with a message on 409 slot taken', async () => {
    const free = (await mockApi.patient.getSlots(DOCTOR.id, DATE)).find((s) => s.available);
    if (!free) throw new Error('seed');
    bookingDraft.setDoctor(DOCTOR);
    bookingDraft.setDate(DATE);
    bookingDraft.setTime(free.time);
    // Someone else books that slot first.
    getDb().appointments.push({
      id: 'apt-other',
      patientId: 'pat-9',
      doctorId: DOCTOR.id,
      date: DATE,
      time: free.time,
      reason: null,
      status: 'CONFIRMED',
      history: [],
      createdAt: new Date().toISOString(),
    });
    await renderWithProviders(<Review />);
    await fireEvent.press(screen.getByTestId('confirm-booking'));
    await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith('/book/time'));
    expect(bookingDraft.get().time).toBeNull();
    expect(bookingDraft.get().notice).toBe('That time was just taken. Please choose another.');
  });

  it('shows the backend message for a duplicate booking', async () => {
    const slots = (await mockApi.patient.getSlots(DOCTOR.id, DATE)).filter((s) => s.available);
    const [first, second] = slots;
    if (!first || !second) throw new Error('seed');
    await mockApi.patient.bookAppointment({ doctorId: DOCTOR.id, date: DATE, time: first.time });
    bookingDraft.setDoctor(DOCTOR);
    bookingDraft.setDate(DATE);
    bookingDraft.setTime(second.time);
    await renderWithProviders(<Review />);
    await fireEvent.press(screen.getByTestId('confirm-booking'));
    await waitFor(() => expect(screen.getByText('You already have an appointment with this doctor on this day.')).toBeTruthy());
  });
});
