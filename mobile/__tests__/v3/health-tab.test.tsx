import AsyncStorage from '@react-native-async-storage/async-storage';
import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

const mockTabs: { name: string; title: string }[] = [];
const mockStack: string[] = [];
jest.mock('expo-router/js-tabs', () => {
  const Tabs = ({ children }: { children: ReactNode }) => children;
  Tabs.Screen = ({ name, options }: { name: string; options: { title: string } }) => {
    mockTabs.push({ name, title: options.title });
    return null;
  };
  return { Tabs };
});

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: () => null,
  Stack: Object.assign(({ children }: { children: ReactNode }) => children, {
    Screen: ({ name }: { name: string }) => {
      mockStack.push(name);
      return null;
    },
  }),
}));

import { Directory } from 'expo-file-system';
import { router } from 'expo-router';

import { mockApi } from '@/api/mock';
import PatientLayout from '@/app/(patient)/_layout';
import PatientTabs from '@/app/(patient)/(tabs)/_layout';
import HealthScreen from '@/app/(patient)/(tabs)/health';
import { sampleDirectory } from '@/config/directory.sample';
import { APP_ROUTES } from '@/features/assistant/knowledge';
import { GlassTabBar } from '@/features/shared/GlassTabBar';
import { isPrivateRoute } from '@/lib/screenPrivacy';
import { resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { tokenStore } from '@/session/tokenStore';
import { ThemeProvider } from '@/theme';
import type { Branch } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const BRANCH = sampleDirectory.branches.find((b) => b.id === 'hemas-thalawathugoda') as Branch;
const ROWS = [
  ['visits', '/visits'],
  ['prescriptions', '/prescriptions'],
  ['labs', '/labs'],
  ['reminders', '/reminders'],
  ['tracker', '/tracker'],
] as const;

beforeEach(async () => {
  mockTabs.length = 0;
  setupMock();
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  await tokenStore.clear();
  await selectBranch(BRANCH);
  await signInAs('PATIENT');
});

afterEach(() => {
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
});

describe('tabs', () => {
  it('has five tabs: the four old ones with the same names and routes, and Health', async () => {
    await render(
      <ThemeProvider initialMode="light">
        <PatientTabs />
      </ThemeProvider>,
    );
    expect(mockTabs).toEqual([
      { name: 'home', title: 'Home' },
      { name: 'appointments', title: 'Appointments' },
      { name: 'health', title: 'Health' },
      { name: 'queue', title: 'Queue' },
      { name: 'profile', title: 'Profile' },
    ]);
    for (const route of ['/home', '/appointments', '/health', '/queue', '/profile']) expect(APP_ROUTES).toContain(route);
  });

  it('the tab bar gives a long name more room than a short one, so five names fit', async () => {
    const names = ['home', 'appointments', 'health', 'queue', 'profile'];
    const routes = names.map((name) => ({ key: name, name }));
    const descriptors = Object.fromEntries(names.map((name) => [name, { options: { title: name } }]));
    const props = {
      state: { index: 0, routes },
      descriptors,
      emitter: { emit: () => ({}) },
      navigateToTab: () => undefined,
      insets: { top: 0, right: 0, bottom: 0, left: 0 },
    };
    await renderWithProviders(<GlassTabBar {...(props as unknown as Parameters<typeof GlassTabBar>[0])} />);
    for (const name of names) {
      expect(screen.getByTestId(`tab-${name}`)).toHaveStyle({ flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minHeight: 60 });
    }
  });
});

describe('signed-in part of the app', () => {
  it('has a title for every new page, and removes old PDFs when it opens and when it closes', async () => {
    mockStack.length = 0;
    const remove = jest.mocked(Directory.prototype.delete);
    const view = await renderWithProviders(<PatientLayout />);
    await waitFor(() =>
      expect(mockStack).toEqual(expect.arrayContaining(['pharmacy/index', 'bills/index', ...ROWS.map(([name]) => `${name}/index`)])),
    );
    const opened = remove.mock.calls.length;
    expect(opened).toBeGreaterThan(0);
    await view.unmount();
    expect(remove.mock.calls.length).toBeGreaterThan(opened);
  });
});

describe('Health tab', () => {
  it.each(ROWS)('the %s row opens %s, a real and protected page', async (row, route) => {
    await renderWithProviders(<HealthScreen />);
    await fireEvent.press(await screen.findByTestId(`health-row-${row}`));
    expect(router.push).toHaveBeenCalledWith(route);
    expect(APP_ROUTES).toContain(route);
    expect(isPrivateRoute(['(patient)', row])).toBe(true);
  });

  it('shows the allergies first and the latest item of every section', async () => {
    const summary = await mockApi.records.getHealthSummary();
    const visit = (await mockApi.records.listVisits()).items[0];
    const lab = (await mockApi.records.listLabReports()).items[0];
    await renderWithProviders(<HealthScreen />);
    expect(await screen.findByText(new RegExp(summary.allergies[0]?.substance ?? 'none'))).toBeTruthy();
    expect(await screen.findByText(new RegExp(visit?.doctor.fullName ?? 'none'))).toBeTruthy();
    expect(await screen.findByText(new RegExp(lab?.title ?? 'none'))).toBeTruthy();
    expect(await screen.findByText(/Added by you/)).toBeTruthy();
    expect(screen.getByText('No reminders set')).toBeTruthy();
  });

  it('never shows "No allergies": an empty list only means that nothing is recorded', async () => {
    jest.spyOn(mockApi.records, 'getHealthSummary').mockResolvedValue({ allergies: [], allergiesReviewedAt: null, history: [] });
    await renderWithProviders(<HealthScreen />);
    expect(await screen.findByText('No allergies recorded')).toBeTruthy();
    expect(screen.getByText(/Tell your doctor/)).toBeTruthy();
    expect(screen.queryByText('No allergies')).toBeNull();
  });

  it('says so when there is nothing yet', async () => {
    const empty = { items: [], page: 1, limit: 1, total: 0, totalPages: 0 };
    jest.spyOn(mockApi.records, 'listVisits').mockResolvedValue(empty);
    jest.spyOn(mockApi.records, 'listPrescriptions').mockResolvedValue(empty);
    jest.spyOn(mockApi.records, 'listLabReports').mockResolvedValue(empty);
    jest.spyOn(mockApi.tracker, 'listReadings').mockResolvedValue(empty);
    await renderWithProviders(<HealthScreen />);
    expect(await screen.findByText('No visits yet')).toBeTruthy();
    expect(await screen.findByText('No prescriptions yet')).toBeTruthy();
    expect(await screen.findByText('No lab reports yet')).toBeTruthy();
    expect(await screen.findByText('No readings yet')).toBeTruthy();
  });

  it('shows loading, not "nothing yet", while the answers are on the way', async () => {
    jest.spyOn(mockApi.records, 'listVisits').mockReturnValue(new Promise(() => undefined));
    await renderWithProviders(<HealthScreen />);
    expect(await screen.findByTestId('health-row-visits')).toBeTruthy();
    expect(screen.queryByText('No visits yet')).toBeNull();
  });

  it('a failed section shows an error with Retry that loads it again, and the rows stay usable', async () => {
    const list = jest.spyOn(mockApi.records, 'getHealthSummary').mockRejectedValueOnce(new Error('down'));
    await renderWithProviders(<HealthScreen />);
    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(screen.queryByText('No allergies recorded')).toBeNull();
    expect(screen.getByTestId('health-row-visits')).toBeTruthy();
    const before = list.mock.calls.length;
    await fireEvent.press(retry);
    await waitFor(() => expect(list.mock.calls.length).toBe(before + 1));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull());
  });

  it('offline with nothing saved says so and does not load forever', async () => {
    onlineManager.setOnline(false);
    await renderWithProviders(<HealthScreen />);
    expect(await screen.findByText('Nothing saved on this phone')).toBeTruthy();
    expect(screen.queryByText('Loading')).toBeNull();
    expect(screen.queryByLabelText('Loading')).toBeNull();
    expect(screen.queryByText('No allergies recorded')).toBeNull();
    expect(screen.queryByText('No visits yet')).toBeNull();
  });

  it('pull to refresh asks for everything again', async () => {
    const visits = jest.spyOn(mockApi.records, 'listVisits');
    const summary = jest.spyOn(mockApi.records, 'getHealthSummary');
    await renderWithProviders(<HealthScreen />);
    await waitFor(() => expect(visits).toHaveBeenCalledTimes(1));
    const [page] = screen.getByTestId('health-screen').queryAll((n) => Boolean(n.props.refreshControl));
    const control = page?.props.refreshControl as { props: { onRefresh: () => void } } | undefined;
    if (!control) throw new Error('no pull to refresh');
    await act(async () => control.props.onRefresh());
    await waitFor(() => expect(visits).toHaveBeenCalledTimes(2));
    expect(summary).toHaveBeenCalledTimes(2);
  });
});
