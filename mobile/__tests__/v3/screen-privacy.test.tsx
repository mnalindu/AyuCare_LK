import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as ScreenCapture from 'expo-screen-capture';
import * as SecureStore from 'expo-secure-store';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';

let mockSegments: string[] = [];
const mockListeners = new Set<() => void>();
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const { useSyncExternalStore } = jest.requireActual<typeof import('react')>('react');
  const subscribe = (l: () => void) => {
    mockListeners.add(l);
    return () => {
      mockListeners.delete(l);
    };
  };
  function MockStack() {
    return <Text>APP CONTENT</Text>;
  }
  MockStack.Screen = () => null;
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
    Stack: MockStack,
    DarkTheme: { colors: {} },
    DefaultTheme: { colors: {} },
    ThemeProvider: ({ children }: { children: ReactNode }) => children,
    useSegments: () => useSyncExternalStore(subscribe, () => mockSegments),
  };
});
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@/theme/fonts', () => ({ useAppFonts: () => true }));
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: jest.fn(async () => true), hideAsync: jest.fn(async () => true) }));

import RootLayout from '@/app/_layout';
import { markSplashPlayed } from '@/components';
import { PrivacySection } from '@/features/lock/PrivacySection';
import { ScreenPrivacyGuard } from '@/features/lock/ScreenPrivacyGuard';
import { LOCK_KEYS, resetLockStoreForTests } from '@/features/lock/store';
import { t } from '@/i18n';
import { isPrivateRoute } from '@/lib/screenPrivacy';
import { clearBranch, resetBranchStoreForTests } from '@/session/branch';
import { tokenStore } from '@/session/tokenStore';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const prevent = jest.mocked(ScreenCapture.preventScreenCaptureAsync);
const allow = jest.mocked(ScreenCapture.allowScreenCaptureAsync);
const hidePreview = jest.mocked(ScreenCapture.enableAppSwitcherProtectionAsync);
const showPreview = jest.mocked(ScreenCapture.disableAppSwitcherProtectionAsync);

async function goTo(segments: string[]) {
  await act(async () => {
    mockSegments = segments;
    mockListeners.forEach((l) => l());
  });
}

const HOME = ['(patient)', '(tabs)', 'home'];
const PRIVATE: string[][] = [
  ['(patient)', '(tabs)', 'health'],
  ['(patient)', 'visits'],
  ['(patient)', 'visits', '[id]'],
  ['(patient)', 'prescriptions', '[id]'],
  ['(patient)', 'labs', '[id]'],
  ['(patient)', 'reminders', 'edit'],
  ['(patient)', 'tracker', '[type]'],
  ['(patient)', 'pharmacy', '[id]'],
  ['(patient)', 'bills'],
  ['(patient)', 'bills', '[id]'],
  ['(patient)', 'pass', '[id]'],
  // These show or ask the reason for the visit.
  ['(patient)', 'appointment', '[id]'],
  ['(patient)', 'book', 'reason'],
  ['(patient)', 'book', 'review'],
];

beforeEach(async () => {
  setupMock();
  mockSegments = HOME;
  resetBranchStoreForTests();
  resetLockStoreForTests();
  for (const key of Object.values(LOCK_KEYS)) await SecureStore.deleteItemAsync(key);
  await AsyncStorage.clear();
  await clearBranch();
  await tokenStore.clear();
  await signInAs('PATIENT');
});

describe('S02 screen privacy', () => {
  it.each(PRIVATE.map((s) => ({ name: s.join('/'), segments: s })))(
    'blocks screen capture and the app-switcher preview while $name is open',
    async ({ segments }) => {
      await renderWithProviders(<ScreenPrivacyGuard />);
      expect(prevent).not.toHaveBeenCalled();
      await goTo(segments);
      expect(prevent).toHaveBeenCalledTimes(1);
      expect(hidePreview).toHaveBeenCalledTimes(1);
      expect(allow).not.toHaveBeenCalled();
      await goTo(HOME);
      expect(allow).toHaveBeenCalledTimes(1);
      expect(showPreview).toHaveBeenCalledTimes(1);
      expect(allow.mock.calls[0]).toEqual(prevent.mock.calls[0]);
    },
  );

  it('keeps the protection between two private screens', async () => {
    await renderWithProviders(<ScreenPrivacyGuard />);
    await goTo(['(patient)', 'visits']);
    await goTo(['(patient)', 'visits', '[id]']);
    expect(prevent).toHaveBeenCalledTimes(1);
    expect(allow).not.toHaveBeenCalled();
  });

  it('uses only the window flag on Android', async () => {
    const os = jest.replaceProperty(Platform, 'OS', 'android');
    try {
      await renderWithProviders(<ScreenPrivacyGuard />);
      await goTo(['(patient)', 'bills']);
      expect(prevent).toHaveBeenCalledTimes(1);
      expect(hidePreview).not.toHaveBeenCalled();
      await goTo(HOME);
      expect(allow).toHaveBeenCalledTimes(1);
    } finally {
      os.restore();
    }
  });

  it('leaves other screens alone', () => {
    const open: string[][] = [[], HOME, ['(patient)', 'book', 'date'], ['(patient)', 'hospital'], ['search'], ['(auth)', 'sign-in']];
    for (const s of open) expect(isPrivateRoute(s)).toBe(false);
  });

  it('survives a phone that cannot block capture', async () => {
    prevent.mockRejectedValueOnce(new Error('unavailable'));
    hidePreview.mockRejectedValueOnce(new Error('unavailable'));
    await renderWithProviders(<ScreenPrivacyGuard />);
    await goTo(['(patient)', 'bills']);
    expect(prevent).toHaveBeenCalledTimes(1);
    expect(hidePreview).toHaveBeenCalledTimes(1);
  });

  it('the patient can turn it off in Profile, and the choice is kept', async () => {
    mockSegments = ['(patient)', 'bills'];
    const ui = (
      <>
        <ScreenPrivacyGuard />
        <PrivacySection />
      </>
    );
    const toggle = () => screen.getByRole('switch', { name: t('screenPrivacy.title') });
    const first = await renderWithProviders(ui);
    await waitFor(() => expect(prevent).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(toggle()).toBeEnabled());
    expect(toggle().props.value).toBe(true);
    await fireEvent(toggle(), 'valueChange', false);
    await waitFor(() => expect(allow).toHaveBeenCalledTimes(1));
    expect(toggle().props.value).toBe(false);
    expect(await SecureStore.getItemAsync(LOCK_KEYS.screenPrivacy)).toBe('off');
    await first.unmount();

    resetLockStoreForTests();
    await renderWithProviders(ui);
    await waitFor(() => expect(toggle()).toBeEnabled());
    expect(toggle().props.value).toBe(false);
  });

  it('protects the whole signed-in app while app lock is on', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    await renderWithProviders(<ScreenPrivacyGuard />);
    await waitFor(() => expect(prevent).toHaveBeenCalledTimes(1));
  });
});

describe('S02 root layout', () => {
  beforeEach(() => markSplashPlayed());

  it('puts the app and the assistant behind the lock', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    let finish: (r: LocalAuthentication.LocalAuthenticationResult) => void = () => undefined;
    jest.mocked(LocalAuthentication.authenticateAsync).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await render(<RootLayout />);
    expect(await screen.findByText(t('lock.title'))).toBeTruthy();
    expect(screen.queryByText('APP CONTENT')).toBeNull();
    expect(screen.queryByTestId('assistant-launcher')).toBeNull();
    await waitFor(() => expect(LocalAuthentication.authenticateAsync).toHaveBeenCalled());
    await act(async () => finish({ success: true }));
    expect(await screen.findByText('APP CONTENT')).toBeTruthy();
  });

  it('turns on protection for private routes', async () => {
    mockSegments = ['(patient)', 'bills', '[id]'];
    await render(<RootLayout />);
    expect(await screen.findByText('APP CONTENT')).toBeTruthy();
    await waitFor(() => expect(prevent).toHaveBeenCalled());
  });
});
