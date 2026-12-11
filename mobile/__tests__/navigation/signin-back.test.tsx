import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

/** The screen counts as focused, so the hardware back handler is registered on mount. */
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: () => null,
}));

import { router } from 'expo-router';

import SignInScreen from '@/app/(auth)/sign-in';
import BranchPickerScreen from '@/app/branch-picker';
import { sampleDirectory } from '@/config/directory.sample';
import { BACK_TO_HOME_LABEL, goBackOrHome, LANDING_ROUTE } from '@/lib/navigation/goBackOrHome';
import { clearBranch, resetBranchStoreForTests, selectBranch } from '@/session/branch';
import type { Branch } from '@/types';

import { setupMock } from '../helpers';
import { renderWithProviders } from '../render';

const WATTALA = sampleDirectory.branches.find((b) => b.id === 'hemas-wattala') as Branch;

beforeEach(async () => {
  setupMock();
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  await clearBranch();
  await selectBranch(WATTALA);
  jest.mocked(router.back).mockClear();
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.canGoBack).mockReturnValue(true);
});

describe('goBackOrHome', () => {
  it('goes back when there is a previous screen', () => {
    goBackOrHome();
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('opens the landing page when there is no previous screen', () => {
    jest.mocked(router.canGoBack).mockReturnValue(false);
    goBackOrHome();
    expect(router.replace).toHaveBeenCalledWith(LANDING_ROUTE);
    expect(router.back).not.toHaveBeenCalled();
  });

  it('uses the real landing route (src/app/index.tsx)', () => {
    expect(LANDING_ROUTE).toBe('/');
  });
});

describe('Sign-in back navigation', () => {
  it('shows a Back button labelled for screen readers', async () => {
    await renderWithProviders(<SignInScreen />);
    const back = await screen.findByTestId('sign-in-back');
    expect(back.props.accessibilityLabel).toBe(BACK_TO_HOME_LABEL);
    expect(back.props.accessibilityRole).toBe('button');
    expect(screen.getByText('Back')).toBeTruthy();
  });

  it('Back button calls router.back() when it can go back', async () => {
    await renderWithProviders(<SignInScreen />);
    await fireEvent.press(await screen.findByTestId('sign-in-back'));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('Back button opens the landing page when there is no previous screen', async () => {
    jest.mocked(router.canGoBack).mockReturnValue(false);
    await renderWithProviders(<SignInScreen />);
    await fireEvent.press(await screen.findByTestId('sign-in-back'));
    expect(router.replace).toHaveBeenCalledWith(LANDING_ROUTE);
  });

  it('registers an Android back handler on focus that handles the press (returns true)', async () => {
    const add = jest.spyOn(BackHandler, 'addEventListener');
    const view = await renderWithProviders(<SignInScreen />);
    await screen.findByTestId('sign-in-back');
    const call = add.mock.calls.find(([event]) => event === 'hardwareBackPress');
    expect(call).toBeDefined();
    // Our handler ignores the event argument.
    const handler = call?.[1] as (() => boolean | null | undefined) | undefined;
    expect(handler?.()).toBe(true);
    expect(router.back).toHaveBeenCalledTimes(1);
    const sub = add.mock.results.find((r, i) => add.mock.calls[i]?.[0] === 'hardwareBackPress')?.value as { remove: jest.Mock | (() => void) };
    const remove = jest.spyOn(sub, 'remove');
    await view.unmount();
    expect(remove).toHaveBeenCalled();
    add.mockRestore();
  });
});

describe('Branch picker back navigation', () => {
  it('always shows the back button, even when the stack reports no previous screen', async () => {
    jest.mocked(router.canGoBack).mockReturnValue(false);
    await renderWithProviders(<BranchPickerScreen />);
    await fireEvent.press(await screen.findByTestId('picker-back'));
    expect(router.replace).toHaveBeenCalledWith(LANDING_ROUTE);
  });

  it('goes back to the previous screen when there is one', async () => {
    await renderWithProviders(<BranchPickerScreen />);
    await fireEvent.press(await screen.findByTestId('picker-back'));
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});
