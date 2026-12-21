import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Calendar from 'expo-calendar/legacy';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform, Pressable, Text } from 'react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({ id: '' })),
  useIsFocused: () => true,
  Redirect: () => null,
}));

import { router, useLocalSearchParams } from 'expo-router';

import { doctorSlotTimes, getDb } from '@/api/mock/db';
import AppointmentsScreen from '@/app/(patient)/(tabs)/appointments';
import AppointmentDetail from '@/app/(patient)/appointment/[id]';
import BookingSuccess from '@/app/(patient)/book/success';
import { sampleDirectory } from '@/config/directory.sample';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { useRescheduleAppointment } from '@/features/patient/hooks';
import { syncVisitReminders, visitStart } from '@/features/patient/visitReminders';
import { VisitReminderSync } from '@/features/patient/VisitReminderSync';
import { cancelBranchNotifications, localNotificationsKey } from '@/lib/localNotifications';
import { resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { useSession } from '@/session/session';
import { tokenStore } from '@/session/tokenStore';
import type { Appointment, AppointmentStatus, Branch } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { makeQueryClient, renderWithProviders } from '../render';

type Scheduled = {
  identifier: string;
  content: { title?: string; body?: string; data?: Record<string, unknown> };
  trigger: { date: Date | number };
};
const fake = Notifications as unknown as {
  __scheduled: () => Scheduled[];
  __setPermission: (s: 'granted' | 'denied' | 'undetermined') => void;
  __reset: () => void;
};

const THALAWATHUGODA = sampleDirectory.branches.find((b) => b.id === 'hemas-thalawathugoda') as Branch;
const HOUR = 60 * 60 * 1000;

/** A demo appointment of the signed-in patient with the given status and time. */
function appointment(status: AppointmentStatus, at?: { date: string; time: string }) {
  const a =
    getDb().appointments.find((x) => x.patientId === getDb().users[0]?.patientId && x.status === status) ??
    getDb().appointments.find((x) => x.patientId === getDb().users[0]?.patientId && x.status === 'CONFIRMED');
  if (!a) throw new Error('No demo appointment');
  a.status = status;
  if (at) Object.assign(a, at);
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: a.id });
  return a;
}

const reminderTimes = () =>
  fake
    .__scheduled()
    .map((n) => new Date(n.trigger.date).getTime())
    .sort((x, y) => x - y);

function Synced({ children }: { children: React.ReactNode }) {
  return (
    <>
      <VisitReminderSync />
      {children}
    </>
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  fake.__reset();
  setupMock();
  resetBranchStoreForTests();
  bookingDraft.reset();
  await AsyncStorage.clear();
  await tokenStore.clear();
  await cancelBranchNotifications(THALAWATHUGODA.id);
  await selectBranch(THALAWATHUGODA);
  await signInAs('PATIENT');
});

describe('book again', () => {
  it('starts booking with the same doctor and no old date or time', async () => {
    const past = appointment('COMPLETED');
    bookingDraft.startBooking();
    bookingDraft.setDoctor({ id: 'other', fullName: 'Other', specialty: 'Other' });
    bookingDraft.setDate('2026-12-24');
    await renderWithProviders(<AppointmentDetail />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Book again' }));
    const draft = bookingDraft.get();
    expect(draft.mode).toBe('book');
    expect(draft.appointmentId).toBeNull();
    expect(draft.doctor?.id).toBe(past.doctorId);
    expect(draft.date).toBeNull();
    expect(draft.time).toBeNull();
    expect(draft.reason).toBe('');
    expect(router.push).toHaveBeenLastCalledWith('/book/date');
  });

  it('is offered only for visits that are over', async () => {
    appointment('CONFIRMED');
    await renderWithProviders(<AppointmentDetail />);
    await screen.findByText('Cancel appointment');
    expect(screen.queryByRole('button', { name: 'Book again' })).toBeNull();
  });
});

describe('visit reminders', () => {
  it('a confirmed booking gets reminders 24 hours and 2 hours before', async () => {
    const a = appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(
      <Synced>
        <AppointmentDetail />
      </Synced>,
    );
    await screen.findByText('Cancel appointment');
    await waitFor(() => expect(fake.__scheduled()).toHaveLength(2));
    const start = new Date('2026-12-14T09:30:00+05:30').getTime();
    expect(visitStart(a).getTime()).toBe(start);
    expect(reminderTimes()).toEqual([start - 24 * HOUR, start - 2 * HOUR]);
  });

  it('a booking the hospital has not confirmed gets none', async () => {
    appointment('REQUESTED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(
      <Synced>
        <AppointmentDetail />
      </Synced>,
    );
    await screen.findByText('Cancel appointment');
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(fake.__scheduled()).toEqual([]);
  });

  it('cancel removes them', async () => {
    appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(
      <Synced>
        <AppointmentDetail />
      </Synced>,
    );
    await waitFor(() => expect(fake.__scheduled()).toHaveLength(2));
    await fireEvent.press(screen.getByTestId('cancel-appointment'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Yes, cancel' }));
    await waitFor(() => expect(fake.__scheduled()).toEqual([]));
  });

  it('reschedule moves them', async () => {
    const a = appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    let move: ((date: string, time: string) => Promise<unknown>) | null = null;
    function Mover() {
      const reschedule = useRescheduleAppointment();
      move = (date, time) => reschedule.mutateAsync({ id: a.id, date, time });
      return null;
    }
    await renderWithProviders(
      <Synced>
        <AppointmentDetail />
        <Mover />
      </Synced>,
    );
    await waitFor(() => expect(fake.__scheduled()).toHaveLength(2));
    const doctor = getDb().doctors.find((d) => d.id === a.doctorId);
    const day = ['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-21'].find((d) =>
      doctor?.workDays.includes(new Date(`${d}T00:00:00+05:30`).getDay()),
    );
    if (!day || !doctor) throw new Error('No working day');
    const time = doctorSlotTimes(doctor, day).find(
      (x) => !getDb().appointments.some((o) => o.doctorId === doctor.id && o.date === day && o.time === x),
    );
    if (!time) throw new Error('No free time');
    await act(async () => {
      await move?.(day, time);
    });
    const start = new Date(`${day}T${time}:00+05:30`).getTime();
    await waitFor(() => expect(reminderTimes()).toEqual([start - 24 * HOUR, start - 2 * HOUR]));
  });

  it('a refresh does not set them twice', async () => {
    appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    const client = makeQueryClient();
    await renderWithProviders(
      <Synced>
        <AppointmentDetail />
      </Synced>,
      client,
    );
    await waitFor(() => expect(fake.__scheduled()).toHaveLength(2));
    await act(async () => {
      await client.refetchQueries();
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(fake.__scheduled()).toHaveLength(2);
  });

  it('a visit the hospital cancelled loses them when only the upcoming list is refreshed', async () => {
    const a = appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await syncVisitReminders(THALAWATHUGODA.id, (await tokenStore.load()).user?.id ?? '', toAppointment(a));
    expect(fake.__scheduled()).toHaveLength(2);
    a.status = 'CANCELLED';
    await renderWithProviders(
      <Synced>
        <AppointmentsScreen />
      </Synced>,
    );
    await waitFor(() => expect(fake.__scheduled()).toEqual([]));
  });

  it('takes the reminders back when their ids cannot be saved', async () => {
    const a = appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    jest.spyOn(SecureStore, 'setItemAsync').mockRejectedValueOnce(new Error('too large'));
    expect(await syncVisitReminders(THALAWATHUGODA.id, 'account-1', toAppointment(a))).toBe(0);
    expect(fake.__scheduled()).toEqual([]);
  });

  it('finds reminders whose saved ids were lost', async () => {
    const a = appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await syncVisitReminders(THALAWATHUGODA.id, 'account-1', toAppointment(a));
    await SecureStore.setItemAsync(localNotificationsKey(THALAWATHUGODA.id), 'damaged');
    await syncVisitReminders(THALAWATHUGODA.id, 'account-1', toAppointment(a));
    expect(fake.__scheduled()).toHaveLength(2);
    await SecureStore.setItemAsync(localNotificationsKey(THALAWATHUGODA.id), 'damaged');
    await cancelBranchNotifications(THALAWATHUGODA.id);
    expect(fake.__scheduled()).toEqual([]);
  });

  it('says only what is really set', async () => {
    // Now is 10 December 07:00: only the 2 hour reminder of 11 December 06:00 can still come.
    appointment('CONFIRMED', { date: '2026-12-11', time: '06:00' });
    await renderWithProviders(<AppointmentDetail />);
    expect(await screen.findByText('Reminder on: 2 hours before.')).toBeTruthy();
    expect(screen.queryByText('Reminders on: 24 hours and 2 hours before.')).toBeNull();
  });

  it('sets no reminder for a time that has already passed', async () => {
    // Now is 10 December 07:00. 24 hours before 11 December 06:00 has passed; 2 hours before has not.
    const a = appointment('CONFIRMED', { date: '2026-12-11', time: '06:00' });
    await syncVisitReminders(THALAWATHUGODA.id, 'account-1', { ...toAppointment(a) });
    expect(reminderTimes()).toEqual([new Date('2026-12-11T04:00:00+05:30').getTime()]);
    await cancelBranchNotifications(THALAWATHUGODA.id);
    await syncVisitReminders(THALAWATHUGODA.id, 'account-1', { ...toAppointment(a), date: '2026-12-10', time: '08:00' });
    expect(fake.__scheduled()).toEqual([]);
  });

  it('says nothing personal in the reminder', async () => {
    const a = appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await syncVisitReminders(THALAWATHUGODA.id, 'account-1', toAppointment(a));
    const text = JSON.stringify(fake.__scheduled().map((n) => n.content));
    const doctor = getDb().doctors.find((d) => d.id === a.doctorId);
    expect(text).toContain('09:30 AM');
    for (const secret of [doctor?.fullName, doctor?.specialty, a.reason, a.id, getDb().users[0]?.fullName]) {
      if (secret) expect(text).not.toContain(secret);
    }
  });

  it('never asks for permission by itself, and sets nothing without it', async () => {
    fake.__setPermission('undetermined');
    appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(
      <Synced>
        <AppointmentDetail />
      </Synced>,
    );
    await screen.findByText('Cancel appointment');
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(fake.__scheduled()).toEqual([]);
  });

  it('Remind me asks for permission and then sets them', async () => {
    fake.__setPermission('undetermined');
    appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(
      <Synced>
        <AppointmentDetail />
      </Synced>,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Remind me' }));
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(fake.__scheduled()).toHaveLength(2));
    expect(await screen.findByText('Reminders on: 24 hours and 2 hours before.')).toBeTruthy();
  });

  it('keeps its list of ids in the secure store, without health details', async () => {
    const a = appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await syncVisitReminders(THALAWATHUGODA.id, 'account-1', toAppointment(a));
    const stored = await SecureStore.getItemAsync(localNotificationsKey(THALAWATHUGODA.id));
    expect(stored).toContain(fake.__scheduled()[0]?.identifier);
    const doctor = getDb().doctors.find((d) => d.id === a.doctorId);
    if (doctor) expect(stored).not.toContain(doctor.fullName);
    if (a.reason) expect(stored).not.toContain(a.reason);
    expect(JSON.stringify(await AsyncStorage.multiGet(await AsyncStorage.getAllKeys()))).not.toContain('notification-');
  });

  it('are all removed on sign-out', async () => {
    const a = appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await syncVisitReminders(THALAWATHUGODA.id, 'account-1', toAppointment(a));
    expect(fake.__scheduled()).toHaveLength(2);
    function SignOut() {
      const { signOut } = useSession();
      return (
        <Pressable onPress={() => signOut()}>
          <Text>Sign out</Text>
        </Pressable>
      );
    }
    await renderWithProviders(<SignOut />, makeQueryClient());
    await fireEvent.press(screen.getByText('Sign out'));
    await waitFor(() => expect(fake.__scheduled()).toEqual([]));
    expect(await SecureStore.getItemAsync(localNotificationsKey(THALAWATHUGODA.id))).toBeNull();
  });
});

describe('add to calendar', () => {
  it('asks nothing until it is tapped', async () => {
    appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(<AppointmentDetail />);
    await screen.findByRole('button', { name: 'Add to calendar' });
    expect(Calendar.createEventInCalendarAsync).not.toHaveBeenCalled();
    expect(Calendar.requestCalendarPermissionsAsync).not.toHaveBeenCalled();
    expect(Calendar.getCalendarPermissionsAsync).not.toHaveBeenCalled();
  });

  it('opens the phone calendar with the time and no reason or health detail', async () => {
    const a = appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(<AppointmentDetail />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add to calendar' }));
    await waitFor(() => expect(Calendar.createEventInCalendarAsync).toHaveBeenCalledTimes(1));
    const [event] = jest.mocked(Calendar.createEventInCalendarAsync).mock.calls[0] ?? [];
    expect(event?.title).toBe('Hospital visit');
    expect(new Date(event?.startDate ?? 0).getTime()).toBe(new Date('2026-12-14T09:30:00+05:30').getTime());
    expect(event?.timeZone).toBe('Asia/Colombo');
    const doctor = getDb().doctors.find((d) => d.id === a.doctorId);
    const text = JSON.stringify(event);
    for (const secret of [doctor?.fullName, doctor?.specialty, a.reason]) if (secret) expect(text).not.toContain(secret);
    expect(event?.notes).toBeUndefined();
  });

  it('on an older iPhone asks for calendar permission only when tapped', async () => {
    const version = jest.spyOn(Platform, 'Version', 'get').mockReturnValue('16.4');
    appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(<AppointmentDetail />);
    const button = await screen.findByRole('button', { name: 'Add to calendar' });
    expect(Calendar.requestCalendarPermissionsAsync).not.toHaveBeenCalled();
    await fireEvent.press(button);
    await waitFor(() => expect(Calendar.createEventInCalendarAsync).toHaveBeenCalledTimes(1));
    expect(Calendar.requestCalendarPermissionsAsync).toHaveBeenCalledTimes(1);
    version.mockRestore();
  });

  it('says so when the calendar cannot open', async () => {
    jest.mocked(Calendar.createEventInCalendarAsync).mockRejectedValueOnce(new Error('not available'));
    appointment('CONFIRMED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(<AppointmentDetail />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add to calendar' }));
    expect(await screen.findByText('Could not open the calendar on this phone.')).toBeTruthy();
  });

  it('is on the success screen after booking too', async () => {
    appointment('REQUESTED', { date: '2026-12-14', time: '09:30' });
    await renderWithProviders(<BookingSuccess />);
    expect(await screen.findByRole('button', { name: 'Add to calendar' })).toBeTruthy();
  });
});

/** The patient's view of a mock appointment, as the server sends it. */
function toAppointment(a: ReturnType<typeof appointment>): Appointment {
  const doctor = getDb().doctors.find((d) => d.id === a.doctorId);
  return {
    id: a.id,
    doctor: { id: a.doctorId, fullName: doctor?.fullName ?? '', specialty: doctor?.specialty ?? '' },
    date: a.date,
    time: a.time,
    reason: a.reason,
    status: a.status,
    canCancel: true,
    canReschedule: true,
    createdAt: a.createdAt,
  };
}
