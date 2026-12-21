import AsyncStorage from '@react-native-async-storage/async-storage';
import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { AppState, Pressable, Text, type AppStateStatus } from 'react-native';

let mockFocused = true;
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({ id: 'doc-1' })),
  useIsFocused: () => mockFocused,
  Redirect: () => null,
}));

import { router, useLocalSearchParams } from 'expo-router';

import { mockApi } from '@/api/mock';
import { getDb } from '@/api/mock/db';
import AppointmentDetail from '@/app/(patient)/appointment/[id]';
import DoctorScreen from '@/app/(patient)/doctors/[id]';
import HospitalScreen from '@/app/(patient)/hospital';
import { sampleDirectory } from '@/config/directory.sample';
import { APP_ROUTES } from '@/features/assistant/knowledge';
import { DOCTOR_TODAY_POLL_MS } from '@/features/hospital/doctorHooks';
import { clearFavourites, favouritesKey, loadFavourites, saveFavourites } from '@/features/hospital/favouritesStore';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { getSelectedBranch, resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { useSession } from '@/session/session';
import { tokenStore } from '@/session/tokenStore';
import type { Branch, DoctorToday, PublicDoctor } from '@/types';

import { FIXED_NOW, setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const branch = (id: string) => sampleDirectory.branches.find((b) => b.id === id) as Branch;
const THALAWATHUGODA = branch('hemas-thalawathugoda');
const WATTALA = branch('hemas-wattala');

const DOCTOR: PublicDoctor = {
  id: 'doc-1',
  fullName: 'Sample Doctor',
  specialty: 'Sample Medicine',
  availableDays: [1, 3],
  room: 'Room 4',
  feeCents: 250_000,
};
const TODAY: DoctorToday = {
  doctorId: 'doc-1',
  date: '2026-12-10',
  session: 'RUNNING',
  startsAt: '16:00',
  endsAt: '20:00',
  nowServing: 'A-12',
  waitingCount: 5,
  estimatedWaitMinutes: 40,
  updatedAt: '2026-12-10T07:00:00+05:30',
};

const doctors = (list: PublicDoctor[]) => jest.spyOn(mockApi.public, 'listDoctors').mockResolvedValue(list);
const today = (over: Partial<DoctorToday> = {}) => jest.spyOn(mockApi.hospital, 'getDoctorToday').mockResolvedValue({ ...TODAY, ...over });
type Node = { children?: (Node | string)[] | null; props?: { accessibilityLabel?: unknown } };
/** All text and spoken labels on the page. */
function text(): string {
  const out: string[] = [];
  const walk = (n: Node | Node[] | string | null) => {
    if (n === null) return;
    if (typeof n === 'string') return void out.push(n);
    if (Array.isArray(n)) return n.forEach(walk);
    if (typeof n.props?.accessibilityLabel === 'string') out.push(n.props.accessibilityLabel);
    n.children?.forEach(walk);
  };
  walk(screen.toJSON() as Node | Node[] | null);
  return out.join(' | ');
}

let appListeners: ((s: AppStateStatus) => void)[] = [];

beforeEach(async () => {
  jest.clearAllMocks();
  mockFocused = true;
  appListeners = [];
  setupMock();
  resetBranchStoreForTests();
  bookingDraft.reset();
  await AsyncStorage.clear();
  await tokenStore.clear();
  await Promise.all([clearFavourites(THALAWATHUGODA.id), clearFavourites(WATTALA.id)]);
  await selectBranch(THALAWATHUGODA);
  await signInAs('PATIENT');
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'doc-1' });
});

afterEach(() => jest.restoreAllMocks());

describe('profile', () => {
  it('shows name, specialty, working days, room, fee and the free days of the next week', async () => {
    doctors([DOCTOR]);
    today();
    jest.spyOn(mockApi.patient, 'getDoctorAvailability').mockResolvedValue([
      { date: '2026-12-10', freeCount: 3 },
      { date: '2026-12-11', freeCount: 0 },
      { date: '2026-12-14', freeCount: 7 },
    ]);
    await renderWithProviders(<DoctorScreen />);
    expect(await screen.findByText('Dr Sample Doctor')).toBeTruthy();
    expect(screen.getByText('Sample Medicine')).toBeTruthy();
    expect(screen.getByText('Mon, Wed')).toBeTruthy();
    expect(screen.getByText('Room 4')).toBeTruthy();
    expect(screen.getByText('LKR 2,500.00')).toBeTruthy();
    expect(await screen.findByTestId('free-day-2026-12-10')).toHaveTextContent(/3 free/);
    expect(screen.getByTestId('free-day-2026-12-11')).toHaveTextContent(/Full/);
    expect(screen.getByTestId('free-day-2026-12-14')).toHaveTextContent(/7 free/);
    expect(mockApi.patient.getDoctorAvailability).toHaveBeenCalledWith('doc-1', '2026-12-10', '2026-12-16');
  });

  it('leaves out what the hospital did not give', async () => {
    doctors([{ id: 'doc-1', fullName: 'Sample Doctor', specialty: 'Sample Medicine' }]);
    today();
    await renderWithProviders(<DoctorScreen />);
    expect(await screen.findByText('Dr Sample Doctor')).toBeTruthy();
    for (const label of ['Working days', 'Room', "Doctor's fee"]) expect(screen.queryByText(label)).toBeNull();
    expect(text()).not.toMatch(/null|undefined|LKR 0/);
  });

  it('a doctor this hospital does not list says so', async () => {
    doctors([]);
    await renderWithProviders(<DoctorScreen />);
    expect(await screen.findByText('Doctor not found')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'See all doctors' }));
    expect(router.replace).toHaveBeenLastCalledWith({ pathname: '/search', params: { filter: 'doctors' } });
    expect(screen.queryByRole('button', { name: 'Book an appointment' })).toBeNull();
  });

  it('an error has Retry', async () => {
    const list = jest.spyOn(mockApi.public, 'listDoctors').mockRejectedValueOnce(new Error('down'));
    await renderWithProviders(<DoctorScreen />);
    list.mockResolvedValue([DOCTOR]);
    await fireEvent.press(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Dr Sample Doctor')).toBeTruthy();
  });
});

describe('today', () => {
  it('shows now serving, people waiting and a labelled estimate', async () => {
    doctors([DOCTOR]);
    today();
    await renderWithProviders(<DoctorScreen />);
    const card = await screen.findByTestId('doctor-today');
    await waitFor(() => expect(card).toHaveTextContent(/Now serving A-12\. 5 people waiting\. About 40 min\./));
    expect(card).toHaveTextContent(/estimate/i);
  });

  it('one person waiting, and no estimate when the server gives none', async () => {
    doctors([DOCTOR]);
    today({ waitingCount: 1, estimatedWaitMinutes: null, nowServing: null });
    await renderWithProviders(<DoctorScreen />);
    const card = await screen.findByTestId('doctor-today');
    await waitFor(() => expect(card).toHaveTextContent(/1 person waiting\./));
    expect(card).not.toHaveTextContent(/About|Now serving|estimate/);
  });

  it.each<[string, Partial<DoctorToday>, RegExp]>([
    [
      'not working',
      { session: 'NOT_WORKING', startsAt: null, endsAt: null, nowServing: null, waitingCount: 0, estimatedWaitMinutes: null },
      /^Not working today$/,
    ],
    [
      'not started',
      { session: 'NOT_STARTED', nowServing: null, waitingCount: 0, estimatedWaitMinutes: null },
      /^Session not started\. Starts at 04:00 PM\.$/,
    ],
    ['ended', { session: 'ENDED', nowServing: null, waitingCount: 0, estimatedWaitMinutes: null }, /^Today's session has ended$/],
  ])('%s: says so instead of a wait of zero', async (_name, over, expected) => {
    doctors([DOCTOR]);
    today(over);
    await renderWithProviders(<DoctorScreen />);
    await waitFor(() => expect(screen.getByTestId('doctor-today-status')).toHaveTextContent(expected));
    expect(screen.getByTestId('doctor-today')).not.toHaveTextContent(/0 people|About 0|waiting/);
  });

  it("never shows yesterday's numbers as today's", async () => {
    doctors([DOCTOR]);
    today({ date: '2026-12-09', updatedAt: '2026-12-09T19:00:00+05:30' });
    await renderWithProviders(<DoctorScreen />);
    await waitFor(() => expect(screen.getByTestId('doctor-today-status')).toHaveTextContent(/^Today's numbers are not here yet\.$/));
    expect(screen.getByTestId('doctor-today')).not.toHaveTextContent(/A-12|waiting|About/);
  });

  it('offline with nothing saved says so instead of loading', async () => {
    doctors([DOCTOR]);
    const first = await renderWithProviders(<DoctorScreen />);
    await screen.findByText('Dr Sample Doctor');
    await first.unmount();
    first.client.removeQueries({ queryKey: ['patient'] });
    onlineManager.setOnline(false);
    await renderWithProviders(<DoctorScreen />, first.client);
    await waitFor(() => expect(screen.getAllByText('Nothing saved on this phone')).toHaveLength(2));
    expect(screen.queryAllByLabelText('Loading')).toEqual([]);
    onlineManager.setOnline(true);
  });

  it('a failed update keeps the page and offers Retry', async () => {
    doctors([DOCTOR]);
    const ask = jest.spyOn(mockApi.hospital, 'getDoctorToday').mockRejectedValueOnce(new Error('down'));
    await renderWithProviders(<DoctorScreen />);
    expect(await screen.findByText('Dr Sample Doctor')).toBeTruthy();
    ask.mockResolvedValue(TODAY);
    await fireEvent.press(await screen.findByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByTestId('doctor-today')).toHaveTextContent(/Now serving A-12/));
  });

  it('shows no patient name or number other than the now-serving number', async () => {
    const real = await mockApi.hospital.getDoctorToday(THALAWATHUGODA, 'doc-1');
    jest.spyOn(mockApi.hospital, 'getDoctorToday').mockResolvedValue({ ...real, session: 'RUNNING', nowServing: 'A-3', waitingCount: 2 });
    await renderWithProviders(<DoctorScreen />);
    await waitFor(() => expect(screen.getByTestId('doctor-today-status')).toBeTruthy());
    await waitFor(() => expect(screen.queryAllByLabelText('Loading')).toEqual([]));
    const page = text();
    for (const p of getDb().patients) {
      expect(page).not.toContain(p.fullName);
      expect(page).not.toContain(p.patientNumber);
      expect(page).not.toContain(p.phone);
    }
    const shown = page.match(/[A-Z]-\d+/g) ?? [];
    expect(shown).toContain('A-3');
    for (const number of shown) expect(number).toBe('A-3');
  });
});

describe('refresh', () => {
  beforeEach(() => {
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      appListeners.push(listener as (s: AppStateStatus) => void);
      return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
    });
    jest.useFakeTimers({ now: FIXED_NOW, doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'queueMicrotask'] });
  });

  async function calls(ms: number) {
    await act(async () => {
      jest.advanceTimersByTime(ms);
    });
    return jest.mocked(mockApi.hospital.getDoctorToday).mock.calls.length;
  }

  it('asks every 15 seconds while the page is open and in front', async () => {
    doctors([DOCTOR]);
    today();
    expect(DOCTOR_TODAY_POLL_MS).toBe(15_000);
    await renderWithProviders(<DoctorScreen />);
    const first = await calls(1_000);
    expect(first).toBeGreaterThan(0);
    expect(await calls(15_000)).toBe(first + 1);
    expect(await calls(15_000)).toBe(first + 2);
  });

  it('does not ask while the app is in the background', async () => {
    doctors([DOCTOR]);
    today();
    await renderWithProviders(<DoctorScreen />);
    const first = await calls(1_000);
    await act(async () => appListeners.forEach((l) => l('background')));
    expect(await calls(60_000)).toBe(first);
    await act(async () => appListeners.forEach((l) => l('active')));
    expect(await calls(16_000)).toBeGreaterThan(first);
  });

  it('does not ask while another page is in front', async () => {
    doctors([DOCTOR]);
    today();
    mockFocused = false;
    await renderWithProviders(<DoctorScreen />);
    const first = await calls(1_000);
    expect(await calls(60_000)).toBe(first);
  });
});

describe('book and links', () => {
  it('Book opens the booking flow with this doctor chosen', async () => {
    doctors([DOCTOR]);
    today();
    bookingDraft.setDoctor({ id: 'old', fullName: 'Old', specialty: 'Old' });
    await renderWithProviders(<DoctorScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Book an appointment' }));
    expect(bookingDraft.get()).toEqual(
      expect.objectContaining({
        mode: 'book',
        doctor: { id: 'doc-1', fullName: 'Sample Doctor', specialty: 'Sample Medicine' },
        date: null,
      }),
    );
    expect(router.push).toHaveBeenLastCalledWith('/book/date');
  });

  it('a free day opens booking on that day', async () => {
    doctors([DOCTOR]);
    today();
    jest.spyOn(mockApi.patient, 'getDoctorAvailability').mockResolvedValue([{ date: '2026-12-14', freeCount: 7 }]);
    await renderWithProviders(<DoctorScreen />);
    await fireEvent.press(await screen.findByTestId('free-day-2026-12-14'));
    expect(bookingDraft.get()).toEqual(expect.objectContaining({ doctor: expect.objectContaining({ id: 'doc-1' }), date: '2026-12-14' }));
    expect(router.push).toHaveBeenLastCalledWith('/book/time');
  });

  it('is opened from the hospital page and from a booking', async () => {
    const hospital = await renderWithProviders(<HospitalScreen />);
    await fireEvent.press(await screen.findByTestId('hospital-doctor-doc-1'));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/doctors/[id]', params: { id: 'doc-1' } });
    await hospital.unmount();

    const [booking] = await mockApi.patient.listAppointments('upcoming');
    if (!booking) throw new Error('seed');
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: booking.id });
    await renderWithProviders(<AppointmentDetail />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Doctor page' }));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/doctors/[id]', params: { id: booking.doctor.id } });
    expect(APP_ROUTES).toContain('/doctors/[id]');
  });
});

function SignOut() {
  const { signOut } = useSession();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Sign out now" onPress={() => void signOut()}>
      <Text>out</Text>
    </Pressable>
  );
}

describe('favourite doctors', () => {
  const star = () => screen.findByRole('switch', { name: 'Favourite doctor' });
  /** The star works once the saved list has been read. */
  const readyStar = async () => {
    await waitFor(async () => expect((await star()).props.accessibilityState?.disabled).toBe(false));
    return star();
  };

  async function favourite() {
    doctors([DOCTOR]);
    today();
    const view = await renderWithProviders(<DoctorScreen />);
    await fireEvent.press(await readyStar());
    await waitFor(async () => expect((await star()).props.accessibilityState).toEqual(expect.objectContaining({ checked: true })));
    const owner = (await tokenStore.load()).user?.id ?? '';
    await waitFor(async () => expect(await loadFavourites(getSelectedBranch()?.id ?? '', owner)).toEqual(['doc-1']));
    await view.unmount();
  }

  async function isFavourite(): Promise<boolean> {
    const view = await renderWithProviders(<DoctorScreen />);
    await readyStar();
    const checked = (await star()).props.accessibilityState?.checked === true;
    await view.unmount();
    return checked;
  }

  it('stays after a restart, in the secure store, without the doctor name', async () => {
    await favourite();
    expect(await isFavourite()).toBe(true);
    const stored = jest.mocked(SecureStore.setItemAsync).mock.calls.filter(([key]) => key.startsWith('favourites.'));
    expect(stored.length).toBeGreaterThan(0);
    for (const [, value] of stored) expect(value).not.toContain('Sample Doctor');
    expect(await AsyncStorage.getAllKeys()).not.toEqual(expect.arrayContaining([expect.stringMatching(/favourite/i)]));
  });

  it('belongs to one branch', async () => {
    await favourite();
    await selectBranch(WATTALA);
    await signInAs('PATIENT');
    expect(await isFavourite()).toBe(false);
    await selectBranch(THALAWATHUGODA);
    await signInAs('PATIENT');
    expect(await isFavourite()).toBe(true);
  });

  it('belongs to one account', async () => {
    await saveFavourites(THALAWATHUGODA.id, 'account-1', ['doc-1']);
    expect(await loadFavourites(THALAWATHUGODA.id, 'account-1')).toEqual(['doc-1']);
    expect(await loadFavourites(THALAWATHUGODA.id, 'account-2')).toEqual([]);
    expect(await loadFavourites(WATTALA.id, 'account-1')).toEqual([]);
  });

  it('a damaged saved list counts as empty', async () => {
    await SecureStore.setItemAsync(favouritesKey(THALAWATHUGODA.id), 'not json');
    expect(await loadFavourites(THALAWATHUGODA.id, 'account-1')).toEqual([]);
  });

  it('is cleared on sign-out', async () => {
    await favourite();
    await renderWithProviders(<SignOut />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sign out now' }));
    await waitFor(() => expect(tokenStore.getAccessToken()).toBeNull());
    await signInAs('PATIENT');
    expect(await isFavourite()).toBe(false);
  });

  it('is cleared when the hospital is switched', async () => {
    await favourite();
    let switchTo: ((b: Branch) => Promise<void>) | null = null;
    function Switcher() {
      switchTo = useSession().switchBranch;
      return null;
    }
    await renderWithProviders(<Switcher />);
    await act(async () => switchTo?.(WATTALA));
    await selectBranch(THALAWATHUGODA);
    await signInAs('PATIENT');
    expect(await isFavourite()).toBe(false);
  });

  it('two quick presses end where they started', async () => {
    doctors([DOCTOR]);
    today();
    await renderWithProviders(<DoctorScreen />);
    const button = await readyStar();
    await act(async () => {
      await fireEvent.press(button);
      await fireEvent.press(button);
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(await loadFavourites(THALAWATHUGODA.id, (await tokenStore.load()).user?.id ?? '')).toEqual([]);
    expect((await star()).props.accessibilityState?.checked).toBe(false);
  });

  it('a sign-out right after a press leaves nothing behind', async () => {
    await saveFavourites(THALAWATHUGODA.id, 'account-1', ['doc-1']);
    const late = saveFavourites(THALAWATHUGODA.id, 'account-1', ['doc-1', 'doc-2']);
    await clearFavourites(THALAWATHUGODA.id);
    await late;
    expect(await loadFavourites(THALAWATHUGODA.id, 'account-1')).toEqual([]);
  });

  it('pressing again removes it', async () => {
    await favourite();
    doctors([DOCTOR]);
    await renderWithProviders(<DoctorScreen />);
    await fireEvent.press(await readyStar());
    await waitFor(async () => expect((await star()).props.accessibilityState?.checked).toBe(false));
  });
});
