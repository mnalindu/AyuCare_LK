import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { AppState, Text, type AppStateStatus } from 'react-native';

import { AppLockGate } from '@/features/lock/AppLockGate';
import { AppLockOffer } from '@/features/lock/AppLockOffer';
import { PrivacySection } from '@/features/lock/PrivacySection';
import { LOCK_KEYS, resetLockStoreForTests } from '@/features/lock/store';
import { sampleDirectory } from '@/config/directory.sample';
import { t } from '@/i18n';
import { clearBranch, resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { useSession } from '@/session/session';
import { tokenStore } from '@/session/tokenStore';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

type AuthResult = LocalAuthentication.LocalAuthenticationResult;

const authenticate = jest.mocked(LocalAuthentication.authenticateAsync);
const enrolledLevel = jest.mocked(LocalAuthentication.getEnrolledLevelAsync);
const SECRET = 'Blood sugar 7.8';

let listeners: ((s: AppStateStatus) => void)[] = [];
async function appState(next: AppStateStatus) {
  await act(async () => listeners.forEach((l) => l(next)));
}
async function awayFor(seconds: number) {
  await appState('background');
  jest.setSystemTime(Date.now() + seconds * 1000);
  await appState('active');
}
/** The phone's unlock page stays open until the test answers it. */
function holdPrompt(): (r: AuthResult) => Promise<void> {
  let finish: (r: AuthResult) => void = () => undefined;
  authenticate.mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  return (r) => act(async () => finish(r));
}

function Status() {
  const { status, signInDemo } = useSession();
  return (
    <Text testID="status" onPress={() => signInDemo()}>
      {status}
    </Text>
  );
}
const app = (
  <>
    <AppLockGate>
      <Text>{SECRET}</Text>
    </AppLockGate>
    <Status />
  </>
);

/** Signed-in app with the lock on, already unlocked once after the start. */
async function openUnlocked() {
  await renderWithProviders(app);
  await screen.findByText(SECRET);
  authenticate.mockClear();
}

beforeEach(async () => {
  setupMock();
  listeners = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((type, listener) => {
    if (type === 'change') listeners.push(listener as (s: AppStateStatus) => void);
    const remove = () => {
      listeners = listeners.filter((l) => l !== listener);
    };
    return { remove } as ReturnType<typeof AppState.addEventListener>;
  });
  authenticate.mockReset().mockResolvedValue({ success: true });
  enrolledLevel.mockReset().mockResolvedValue(LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG);
  resetBranchStoreForTests();
  resetLockStoreForTests();
  for (const key of Object.values(LOCK_KEYS)) await SecureStore.deleteItemAsync(key);
  await AsyncStorage.clear();
  await clearBranch();
  await tokenStore.clear();
  await signInAs('PATIENT');
});

describe('S02 app lock', () => {
  it('is off by default and then never asks', async () => {
    await renderWithProviders(app);
    await screen.findByText(SECRET);
    await awayFor(3600);
    expect(screen.getByText(SECRET)).toBeTruthy();
    expect(authenticate).not.toHaveBeenCalled();
  });

  it('asks to unlock after more than 60 seconds in the background and hides content until then', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    await openUnlocked();
    const answer = holdPrompt();
    await awayFor(61);
    expect(screen.queryByText(SECRET, { includeHiddenElements: true })).toBeNull();
    expect(screen.getByText(t('lock.title'))).toBeTruthy();
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    await answer({ success: true });
    expect(await screen.findByText(SECRET)).toBeTruthy();
  });

  it('does not ask after 60 seconds or less', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    await openUnlocked();
    await awayFor(60);
    expect(screen.getByText(SECRET)).toBeTruthy();
    expect(authenticate).not.toHaveBeenCalled();
  });

  it('covers the content while the app is in the background', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    await openUnlocked();
    await appState('background');
    expect(screen.getByTestId('app-lock-cover')).toBeTruthy();
    await appState('active');
    expect(screen.queryByTestId('app-lock-cover')).toBeNull();
  });

  it('asks when the phone clock was turned back', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    await openUnlocked();
    authenticate.mockResolvedValue({ success: false, error: 'user_cancel' });
    await awayFor(-600);
    expect(screen.queryByText(SECRET)).toBeNull();
  });

  it('asks when the app starts with a saved session', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    authenticate.mockResolvedValue({ success: false, error: 'user_cancel' });
    await renderWithProviders(app);
    expect(await screen.findByText(t('lock.title'))).toBeTruthy();
    expect(screen.queryByText(SECRET)).toBeNull();
  });

  it('asks when the lock setting cannot be read', async () => {
    authenticate.mockResolvedValue({ success: false, error: 'user_cancel' });
    const read = jest.mocked(SecureStore.getItemAsync);
    const original = read.getMockImplementation();
    if (!original) throw new Error('expected the SecureStore mock');
    read.mockImplementation(async (key) => {
      if (key === LOCK_KEYS.appLock) throw new Error('keystore');
      return original(key);
    });
    try {
      await renderWithProviders(app);
      expect(await screen.findByText(t('lock.title'))).toBeTruthy();
      expect(screen.queryByText(SECRET)).toBeNull();
    } finally {
      read.mockImplementation(original);
    }
  });

  it('does not stay on an empty page when the saved session cannot be cleared', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    const load = jest.spyOn(tokenStore, 'load').mockRejectedValueOnce(new Error('keystore'));
    await renderWithProviders(app);
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signedOut'));
    expect(screen.getByText(SECRET)).toBeTruthy();
    load.mockRestore();
  });

  it('does not lock again after a slow PIN entry', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    await openUnlocked();
    const answer = holdPrompt();
    await awayFor(61);
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    // The Android PIN page puts the app in the background.
    await appState('background');
    jest.setSystemTime(Date.now() + 90_000);
    await answer({ success: true });
    await appState('active');
    expect(screen.getByText(SECRET)).toBeTruthy();
    expect(authenticate).toHaveBeenCalledTimes(1);
  });

  it('does not ask right after signing in with the password', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    await tokenStore.clear();
    await renderWithProviders(app);
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signedOut'));
    await fireEvent.press(screen.getByTestId('status'));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signedIn'));
    expect(screen.getByText(SECRET)).toBeTruthy();
    expect(authenticate).not.toHaveBeenCalled();
  });
});

describe('S02 app lock and a saved session of another hospital', () => {
  it('asks when choosing a hospital opens a saved session', async () => {
    const branch = sampleDirectory.branches[0];
    if (!branch) throw new Error('expected a sample branch');
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    await tokenStore.clear();
    await selectBranch(branch);
    await signInAs('PATIENT');
    // As after a new install on iPhone: the keychain is still there, the chosen hospital is not.
    await clearBranch();
    authenticate.mockResolvedValue({ success: false, error: 'user_cancel' });
    await renderWithProviders(app);
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signedOut'));
    await act(async () => selectBranch(branch));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signedIn'));
    expect(screen.getByText(t('lock.title'))).toBeTruthy();
    expect(screen.queryByText(SECRET)).toBeNull();
    await tokenStore.clear();
  });
});

describe('S02 app lock failure', () => {
  async function openFailing(error: LocalAuthentication.LocalAuthenticationError = 'authentication_failed') {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    authenticate.mockResolvedValue({ success: false, error });
    await renderWithProviders(app);
    await screen.findByText(t('lock.title'));
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
  }

  it('offers retry or sign out, and shows no data', async () => {
    await openFailing();
    expect(await screen.findByText(t('lock.failed'))).toBeTruthy();
    expect(screen.queryByText(SECRET, { includeHiddenElements: true })).toBeNull();
    expect(screen.getByRole('button', { name: t('lock.signOut') })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: t('lock.unlock') }));
    expect(authenticate).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(SECRET)).toBeNull();

    authenticate.mockResolvedValue({ success: true });
    await fireEvent.press(await screen.findByRole('button', { name: t('lock.unlock') }));
    expect(await screen.findByText(SECRET)).toBeTruthy();
  });

  it('stays locked when the phone throws an error', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    authenticate.mockRejectedValue(new Error('native'));
    await renderWithProviders(app);
    expect(await screen.findByText(t('lock.failed'))).toBeTruthy();
    expect(screen.queryByText(SECRET)).toBeNull();
  });

  it.each([
    ['passcode_not_set', 'lock.noScreenLock'],
    ['lockout', 'lock.lockout'],
  ] as const)('explains %s and stays locked', async (error, key) => {
    await openFailing(error);
    expect(await screen.findByText(t(key))).toBeTruthy();
    expect(screen.queryByText(SECRET)).toBeNull();
  });

  it('signs out from the lock after a confirmation', async () => {
    await openFailing();
    await fireEvent.press(await screen.findByRole('button', { name: t('lock.signOut') }));
    expect(screen.getByTestId('status')).toHaveTextContent('signedIn');
    await fireEvent.press(screen.getByTestId('confirm-sheet-confirm'));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signedOut'));
    expect(tokenStore.getAccessToken()).toBeNull();
  });
});

describe('S02 lock settings', () => {
  const lockSwitch = () => screen.getByRole('switch', { name: t('lock.settingTitle') });

  it('turns on only after the phone confirms the owner, and is kept in SecureStore only', async () => {
    await renderWithProviders(<PrivacySection />);
    await waitFor(() => expect(lockSwitch()).toBeEnabled());
    expect(lockSwitch().props.value).toBe(false);

    authenticate.mockResolvedValue({ success: false, error: 'user_cancel' });
    await fireEvent(lockSwitch(), 'valueChange', true);
    expect(authenticate).toHaveBeenCalledTimes(1);
    expect(lockSwitch().props.value).toBe(false);
    expect(await SecureStore.getItemAsync(LOCK_KEYS.appLock)).toBeNull();

    authenticate.mockResolvedValue({ success: true });
    await fireEvent(lockSwitch(), 'valueChange', true);
    await waitFor(() => expect(lockSwitch().props.value).toBe(true));
    expect(await SecureStore.getItemAsync(LOCK_KEYS.appLock)).toBe('on');
    expect((await AsyncStorage.getAllKeys()).join()).not.toMatch(/lock/i);
  });

  it('says what to do when the phone has no screen lock', async () => {
    enrolledLevel.mockResolvedValue(LocalAuthentication.SecurityLevel.NONE);
    await renderWithProviders(<PrivacySection />);
    await waitFor(() => expect(lockSwitch()).toBeEnabled());
    await fireEvent(lockSwitch(), 'valueChange', true);
    expect(await screen.findByText(t('lock.needsScreenLock'))).toBeTruthy();
    expect(lockSwitch().props.value).toBe(false);
  });

  it('needs the phone lock to turn it off', async () => {
    await SecureStore.setItemAsync(LOCK_KEYS.appLock, 'on');
    await renderWithProviders(<PrivacySection />);
    await waitFor(() => expect(lockSwitch().props.value).toBe(true));
    authenticate.mockResolvedValue({ success: false, error: 'user_cancel' });
    await fireEvent(lockSwitch(), 'valueChange', false);
    expect(lockSwitch().props.value).toBe(true);
    authenticate.mockResolvedValue({ success: true });
    await fireEvent(lockSwitch(), 'valueChange', false);
    await waitFor(() => expect(lockSwitch().props.value).toBe(false));
  });
});

describe('S02 app lock offer', () => {
  it('is shown once after sign-in and not again', async () => {
    const first = await renderWithProviders(<AppLockOffer />);
    expect(await screen.findByText(t('lock.offerTitle'))).toBeTruthy();
    await fireEvent.press(screen.getByText(t('lock.offerLater')));
    await waitFor(() => expect(screen.queryByText(t('lock.offerTitle'))).toBeNull());
    expect(authenticate).not.toHaveBeenCalled();
    await first.unmount();

    resetLockStoreForTests();
    await renderWithProviders(
      <>
        <AppLockOffer />
        <PrivacySection />
      </>,
    );
    await waitFor(() => expect(screen.getByRole('switch', { name: t('lock.settingTitle') })).toBeEnabled());
    expect(screen.queryByText(t('lock.offerTitle'))).toBeNull();
  });

  it('turns the lock on when accepted', async () => {
    await renderWithProviders(<AppLockOffer />);
    await screen.findByText(t('lock.offerTitle'));
    await fireEvent.press(screen.getByTestId('confirm-sheet-confirm'));
    await waitFor(() => expect(screen.queryByText(t('lock.offerTitle'))).toBeNull());
    expect(await SecureStore.getItemAsync(LOCK_KEYS.appLock)).toBe('on');
  });

  it('is not shown when the phone has no screen lock or the user is signed out', async () => {
    enrolledLevel.mockResolvedValue(LocalAuthentication.SecurityLevel.NONE);
    const offer = (
      <>
        <AppLockOffer />
        <Status />
      </>
    );
    const first = await renderWithProviders(offer);
    await waitFor(() => expect(enrolledLevel).toHaveBeenCalled());
    expect(screen.queryByText(t('lock.offerTitle'))).toBeNull();
    await first.unmount();

    enrolledLevel.mockResolvedValue(LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG);
    await tokenStore.clear();
    await renderWithProviders(offer);
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signedOut'));
    expect(screen.queryByText(t('lock.offerTitle'))).toBeNull();
  });
});
