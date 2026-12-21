import AsyncStorage from '@react-native-async-storage/async-storage';
import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: () => null,
}));

import { router } from 'expo-router';
import { AppState, Linking, Platform, type AppStateStatus } from 'react-native';

import { mockApi } from '@/api/mock';
import PatientHome from '@/app/(patient)/(tabs)/home';
import HospitalScreen from '@/app/(patient)/hospital';
import BranchPickerScreen from '@/app/branch-picker';
import { sampleDirectory } from '@/config/directory.sample';
import { APP_ROUTES } from '@/features/assistant/knowledge';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { getSelectedBranch, resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { tokenStore } from '@/session/tokenStore';
import type { Branch, BranchInfo } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const branch = (id: string) => sampleDirectory.branches.find((b) => b.id === id) as Branch;
const THALAWATHUGODA = branch('hemas-thalawathugoda');
const WATTALA = branch('hemas-wattala');

/** Every detail a hospital can give. Synthetic. Today in the tests is Thursday, 10 December 2026. */
const FULL: Partial<BranchInfo> = {
  city: 'Sample City',
  contact: { phone: '011 000 0001', email: 'desk@example.com', address: 'No 1, Sample Road', emergencyPhone: '011 000 0009' },
  location: { latitude: 6.9, longitude: 79.95 },
  openingHours: [
    { day: 4, open: '16:00', close: '20:00' },
    { day: 4, open: '08:00', close: '12:00' },
    { day: 6, open: '09:00', close: '13:00' },
  ],
  departments: [
    { name: 'Sample department', description: 'Second floor' },
    { name: 'Second sample department', description: null },
  ],
  services: ['Sample service A', 'Sample service B'],
};
const NOTHING: Partial<BranchInfo> = {
  contact: { phone: null, email: null, address: null, emergencyPhone: null },
  location: null,
  openingHours: [],
  departments: [],
  services: [],
};

let info: BranchInfo;
const give = (over: Partial<BranchInfo>) => jest.spyOn(mockApi.hospital, 'getBranchInfo').mockResolvedValue({ ...info, ...over });
const button = (name: string | RegExp) => screen.queryByRole('button', { name });
const pullToRefresh = async () => {
  const [page] = screen.getByTestId('hospital-screen').queryAll((n) => Boolean(n.props.refreshControl));
  const control = page?.props.refreshControl as { props: { onRefresh: () => void } } | undefined;
  if (!control) throw new Error('no pull to refresh');
  await act(async () => control.props.onRefresh());
};

beforeEach(async () => {
  jest.clearAllMocks();
  setupMock();
  resetBranchStoreForTests();
  bookingDraft.reset();
  await AsyncStorage.clear();
  await tokenStore.clear();
  await selectBranch(THALAWATHUGODA);
  await signInAs('PATIENT');
  info = await mockApi.hospital.getBranchInfo(THALAWATHUGODA);
});

afterEach(() => {
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
});

describe('details of the hospital', () => {
  it('shows name, city, hours, services, departments and contacts as the server sent them', async () => {
    give(FULL);
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByText('Sample service A')).toBeTruthy();
    expect(screen.getByText(info.name)).toBeTruthy();
    for (const text of [
      'Sample City',
      'Sample service B',
      'Sample department',
      'Second floor',
      'Second sample department',
      'No 1, Sample Road',
    ])
      expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByText(/011 000 0001/)).toBeTruthy();
    expect(screen.getByText(/011 000 0009/)).toBeTruthy();
    expect(screen.getByText('desk@example.com')).toBeTruthy();
    expect(screen.getByTestId('hospital-today')).toHaveTextContent(/08:00 AM - 12:00 PM, 04:00 PM - 08:00 PM/);
    expect(screen.getByTestId('hospital-hours-6')).toHaveTextContent(/09:00 AM - 01:00 PM/);
    expect(screen.getByTestId('hospital-hours-0')).toHaveTextContent(/Closed/);
  });

  it('leaves out everything the hospital did not give, and says that details are missing', async () => {
    give(NOTHING);
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByText('No details yet')).toBeTruthy();
    for (const title of ['Services', 'Departments', 'Opening hours', 'Contact']) expect(screen.queryByText(title)).toBeNull();
    expect(screen.queryByTestId('hospital-today')).toBeNull();
    expect(screen.queryByText(/closed|null|undefined/i)).toBeNull();
    expect(button('Book an appointment')).toBeTruthy();
  });

  it('shows the part that was given when only some is there', async () => {
    give({ ...NOTHING, contact: { phone: '1990 (24 hours)', email: null, address: 'No 1, Sample Road', emergencyPhone: null } });
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByText('1990 (24 hours)')).toBeTruthy();
    expect(screen.getByTestId('hospital-contact-address')).toBeTruthy();
    expect(button('Call')).toBeNull();
    expect(button('Directions')).toBeTruthy();
    expect(screen.queryByTestId('hospital-contact-email')).toBeNull();
    expect(screen.queryByTestId('hospital-contact-emergency')).toBeNull();
    expect(screen.queryByText('No details yet')).toBeNull();
  });

  it('long texts are not cut', async () => {
    const long = 'A long sample text '.repeat(12).trim();
    give({
      ...NOTHING,
      services: [`S ${long}`],
      departments: [{ name: 'D', description: `D ${long}` }],
      contact: { ...info.contact, address: `A ${long}` },
    });
    await renderWithProviders(<HospitalScreen />);
    expect((await screen.findByText(`S ${long}`)).props.numberOfLines).toBeUndefined();
    for (const start of ['D', 'A']) expect(screen.getByText(`${start} ${long}`).props.numberOfLines).toBeUndefined();
  });

  it('changes to the hours of the next day while the page stays open', async () => {
    const listeners: ((s: AppStateStatus) => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      listeners.push(listener as (s: AppStateStatus) => void);
      return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
    });
    give(FULL);
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByTestId('hospital-today')).toHaveTextContent(/Today: 08:00 AM/);
    jest.setSystemTime(new Date('2026-12-11T09:00:00+05:30'));
    await act(async () => listeners.forEach((l) => l('active')));
    expect(screen.getByTestId('hospital-today')).toHaveTextContent(/Closed today/);
  });

  it('a hospital with hours but none today says closed today', async () => {
    give({ ...NOTHING, openingHours: [{ day: 6, open: '09:00', close: '13:00' }] });
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByTestId('hospital-today')).toHaveTextContent(/Closed today/);
  });

  it('a sample hospital keeps its badge, a real one has none', async () => {
    const sample = await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByText('Sample')).toBeTruthy();
    await sample.unmount();
    await selectBranch({ ...THALAWATHUGODA, isSample: false });
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByText(info.name)).toBeTruthy();
    expect(screen.queryByText('Sample')).toBeNull();
  });
});

describe('call, email and directions', () => {
  it('open the own details of this branch', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    give(FULL);
    await renderWithProviders(<HospitalScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Call' }));
    expect(open).toHaveBeenLastCalledWith('tel:0110000001');
    await fireEvent.press(screen.getByRole('button', { name: 'Directions' }));
    expect(open).toHaveBeenLastCalledWith(expect.stringMatching(/^geo:6\.9,79\.95/));
    await fireEvent.press(screen.getByRole('button', { name: /^Email/ }));
    expect(open).toHaveBeenLastCalledWith('mailto:desk@example.com');
    await fireEvent.press(screen.getByRole('button', { name: /^Emergency number/ }));
    expect(open).toHaveBeenLastCalledWith('tel:0110000009');
  });

  it('are not there when the hospital did not give them', async () => {
    give({ ...FULL, contact: NOTHING.contact as BranchInfo['contact'], location: null });
    await renderWithProviders(<HospitalScreen />);
    await screen.findByText('Sample service A');
    for (const name of ['Call', 'Directions', /^Email/, /^Emergency/]) expect(button(name)).toBeNull();
  });

  it('only an address is enough for directions', async () => {
    give({ ...FULL, location: null });
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByRole('button', { name: 'Directions' })).toBeTruthy();
  });

  it('says so when the phone cannot open it', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no app'));
    give(FULL);
    await renderWithProviders(<HospitalScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Call' }));
    expect(await screen.findByText('Your phone could not open this.')).toBeTruthy();
  });
});

describe('links', () => {
  it('open pharmacy, lab reports, bills and all doctors', async () => {
    await renderWithProviders(<HospitalScreen />);
    for (const route of ['/pharmacy', '/labs', '/bills']) {
      await fireEvent.press(await screen.findByTestId(`hospital-link-${route.slice(1)}`));
      expect(router.push).toHaveBeenLastCalledWith(route);
    }
    await fireEvent.press(await screen.findByRole('button', { name: 'See all doctors' }));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/search', params: { filter: 'doctors' } });
  });

  it('a feature that is off has no link', async () => {
    give({ features: { ...info.features, labs: false } });
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByTestId('hospital-link-bills')).toBeTruthy();
    expect(screen.queryByTestId('hospital-link-labs')).toBeNull();
  });

  it('booking starts fresh, without a choice left from before', async () => {
    bookingDraft.setDoctor({ id: 'old', fullName: 'Old', specialty: 'Old' });
    await renderWithProviders(<HospitalScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Book an appointment' }));
    expect(router.push).toHaveBeenLastCalledWith('/book');
    expect(bookingDraft.get().doctor).toBeNull();
  });

  it('shows the first six doctors of this branch, and each opens the page of that doctor', async () => {
    const asked = jest.spyOn(mockApi.public, 'listDoctors');
    const base = await mockApi.public.listDoctors(THALAWATHUGODA);
    const many = Array.from({ length: 8 }, (_, i) => ({
      id: `d${i}`,
      fullName: `Sample Doctor ${i}`,
      specialty: base[0]?.specialty ?? '',
    }));
    asked.mockResolvedValue(many);
    await renderWithProviders(<HospitalScreen />);
    await screen.findByTestId('hospital-doctor-d0');
    expect(screen.getAllByTestId(/^hospital-doctor-/)).toHaveLength(6);
    expect(asked).toHaveBeenLastCalledWith(expect.objectContaining({ id: THALAWATHUGODA.id }));
    await fireEvent.press(screen.getByTestId('hospital-doctor-d1'));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/doctors/[id]', params: { id: 'd1' } });
  });

  it('asks for the selected branch only', async () => {
    await selectBranch(WATTALA);
    await signInAs('PATIENT');
    const ask = jest.spyOn(mockApi.hospital, 'getBranchInfo');
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByTestId('hospital-link-bills')).toBeTruthy();
    expect(screen.queryByTestId('hospital-link-labs')).toBeNull();
    for (const [b] of ask.mock.calls) expect(b.id).toBe(WATTALA.id);
  });

  it('is the first tile of "Your hospital" on Home', async () => {
    await renderWithProviders(<PatientHome />);
    const [first] = await screen.findAllByTestId(/^hospital-tile-/);
    expect(first?.props.testID).toBe('hospital-tile-hospital');
    await fireEvent.press(screen.getByTestId('hospital-tile-hospital'));
    expect(router.push).toHaveBeenLastCalledWith('/hospital');
    expect(APP_ROUTES).toContain('/hospital');
  });
});

describe('switch hospital', () => {
  it('opens the existing picker, which asks first and then signs out', async () => {
    const page = await renderWithProviders(<HospitalScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Switch hospital' }));
    expect(router.push).toHaveBeenLastCalledWith('/branch-picker');
    expect(getSelectedBranch()?.id).toBe(THALAWATHUGODA.id);
    expect(tokenStore.getAccessToken()).not.toBeNull();
    await page.unmount();

    await renderWithProviders(<BranchPickerScreen />);
    await fireEvent.press(await screen.findByTestId('branch-hemas-wattala'));
    expect(await screen.findByText('You will be signed out of Thalawathugoda. You can sign in to Wattala next.')).toBeTruthy();
    expect(getSelectedBranch()?.id).toBe(THALAWATHUGODA.id);
    await fireEvent.press(screen.getByTestId('confirm-sheet-confirm'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/sign-in'));
    expect(getSelectedBranch()?.id).toBe(WATTALA.id);
    expect(tokenStore.getAccessToken()).toBeNull();
  });
});

describe('states', () => {
  it('shows a skeleton first', async () => {
    jest.spyOn(mockApi.hospital, 'getBranchInfo').mockReturnValue(new Promise(() => undefined));
    await renderWithProviders(<HospitalScreen />);
    expect((await screen.findAllByTestId(/^hospital-doctor-/)).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText('Loading').length).toBeGreaterThan(0);
    expect(screen.queryByText('No details yet')).toBeNull();
  });

  it('an error has Retry, and the hospital can still be switched', async () => {
    const ask = jest.spyOn(mockApi.hospital, 'getBranchInfo').mockRejectedValueOnce(new Error('down'));
    await renderWithProviders(<HospitalScreen />);
    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(button('Switch hospital')).toBeTruthy();
    ask.mockResolvedValue({ ...info, ...FULL });
    await fireEvent.press(retry);
    expect(await screen.findByText('Sample service A')).toBeTruthy();
    expect(button('Retry')).toBeNull();
  });

  it('when only the doctors fail, the rest stays and Retry loads them', async () => {
    const ask = jest.spyOn(mockApi.public, 'listDoctors').mockRejectedValueOnce(new Error('down'));
    give(FULL);
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByText('Sample service A')).toBeTruthy();
    await fireEvent.press(await screen.findByRole('button', { name: 'Retry' }));
    expect((await screen.findAllByTestId(/^hospital-doctor-/)).length).toBeGreaterThan(0);
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('a hospital without doctors in the app says so', async () => {
    jest.spyOn(mockApi.public, 'listDoctors').mockResolvedValue([]);
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByText('No doctors listed yet')).toBeTruthy();
    expect(button('See all doctors')).toBeNull();
  });

  it('pull to refresh asks for both again', async () => {
    const doctors = jest.spyOn(mockApi.public, 'listDoctors');
    const ask = give(FULL);
    await renderWithProviders(<HospitalScreen />);
    await screen.findByText('Sample service A');
    await waitFor(() => expect(doctors).toHaveBeenCalledTimes(1));
    give({ ...FULL, services: ['New service'] });
    await pullToRefresh();
    expect(await screen.findByText('New service')).toBeTruthy();
    expect(ask).toHaveBeenCalledTimes(2);
    expect(doctors).toHaveBeenCalledTimes(2);
  });

  it('offline shows the details that were loaded before', async () => {
    give(FULL);
    const first = await renderWithProviders(<HospitalScreen />);
    await screen.findByText('Sample service A');
    await first.unmount();
    onlineManager.setOnline(false);
    await renderWithProviders(<HospitalScreen />, first.client);
    expect(await screen.findByText('Sample service A')).toBeTruthy();
    expect(screen.getByTestId('offline-banner')).toBeTruthy();
    expect(button('Call')).toBeTruthy();
  });

  it('offline says when the doctors are not saved', async () => {
    give(FULL);
    jest.spyOn(mockApi.public, 'listDoctors').mockRejectedValue(new Error('down'));
    const first = await renderWithProviders(<HospitalScreen />);
    await screen.findByText('Sample service A');
    await first.unmount();
    first.client.removeQueries({ queryKey: ['public'] });
    onlineManager.setOnline(false);
    await renderWithProviders(<HospitalScreen />, first.client);
    expect(await screen.findByText('The doctors are not saved on this phone.')).toBeTruthy();
  });

  it('offline with nothing saved says so and does not load forever', async () => {
    onlineManager.setOnline(false);
    await renderWithProviders(<HospitalScreen />);
    expect(await screen.findByText('Nothing saved on this phone')).toBeTruthy();
    expect(screen.queryByLabelText('Loading')).toBeNull();
  });
});
