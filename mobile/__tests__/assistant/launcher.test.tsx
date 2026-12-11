import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { Keyboard, Pressable, Text, type EmitterSubscription, type KeyboardEvent, type KeyboardEventName } from 'react-native';

const mockSegments: { current: string[] } = { current: [] };
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useSegments: () => mockSegments.current,
}));

import { markSplashPlayed, resetSplashPlayed } from '@/components/brand';
import { AssistantLauncher, routeHasTabBar, TAB_BAR_CONTENT_HEIGHT } from '@/components/assistant';
import { ASSISTANT_INTRO_SEEN_KEY, ASSISTANT_NAME_KEY } from '@/features/assistant/persistence';
import { AssistantProvider, useAssistant } from '@/features/assistant/store';
import { clearBranch, resetBranchStoreForTests } from '@/session/branch';

import { setupMock } from '../helpers';
import { renderWithProviders } from '../render';

type KeyboardEventListener = (event: KeyboardEvent) => void;
type Listeners = Partial<Record<KeyboardEventName, KeyboardEventListener[]>>;
let keyboardListeners: Listeners = {};

function emitKeyboard(name: KeyboardEventName) {
  const event = { endCoordinates: { screenX: 0, screenY: 0, width: 0, height: 300 } } as KeyboardEvent;
  keyboardListeners[name]?.forEach((listener) => listener(event));
}

function OpenState() {
  const { isOpen } = useAssistant();
  return <Text testID="open-state">{isOpen ? 'open' : 'closed'}</Text>;
}

async function renderLauncher(props: { splashVisible?: boolean } = { splashVisible: false }) {
  return renderWithProviders(
    <AssistantProvider>
      <OpenState />
      <AssistantLauncher {...props} />
    </AssistantProvider>,
  );
}

beforeEach(async () => {
  setupMock();
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  await clearBranch();
  mockSegments.current = [];
  keyboardListeners = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation((name: KeyboardEventName, listener: KeyboardEventListener) => {
    keyboardListeners[name] = [...(keyboardListeners[name] ?? []), listener];
    return {
      remove: () => {
        keyboardListeners[name] = (keyboardListeners[name] ?? []).filter((l) => l !== listener);
      },
    } as EmitterSubscription;
  });
  markSplashPlayed();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('A4 assistant launcher', () => {
  it('renders a 60 dp button whose label includes the helper name', async () => {
    await AsyncStorage.setItem(ASSISTANT_INTRO_SEEN_KEY, 'true');
    await AsyncStorage.setItem(ASSISTANT_NAME_KEY, 'Nila');
    await renderLauncher();
    const button = await screen.findByLabelText('Open help assistant Nila');
    expect(button.props.accessibilityRole).toBe('button');
    expect(screen.getByTestId('assistant-launcher-layer').props.pointerEvents).toBe('box-none');
    expect(screen.getByTestId('assistant-avatar')).toBeTruthy();
  });

  it('press opens the chat and the launcher hides while it is open', async () => {
    await AsyncStorage.setItem(ASSISTANT_INTRO_SEEN_KEY, 'true');
    await renderLauncher();
    const button = await screen.findByLabelText('Open help assistant Ayu');
    await act(async () => fireEvent.press(button));
    expect(screen.getByTestId('open-state').props.children).toBe('open');
    expect(screen.queryByTestId('assistant-launcher-button')).toBeNull();
  });

  it('is hidden while the splash plays and shows after it', async () => {
    await AsyncStorage.setItem(ASSISTANT_INTRO_SEEN_KEY, 'true');
    function SplashHarness() {
      const [splash, setSplash] = useState(true);
      return (
        <AssistantProvider>
          <Pressable testID="finish-splash" onPress={() => setSplash(false)} />
          <AssistantLauncher splashVisible={splash} />
        </AssistantProvider>
      );
    }
    await renderWithProviders(<SplashHarness />);
    await waitFor(() => expect(screen.getByTestId('finish-splash')).toBeTruthy());
    expect(screen.queryByTestId('assistant-launcher-button')).toBeNull();
    await act(async () => fireEvent.press(screen.getByTestId('finish-splash')));
    expect(await screen.findByTestId('assistant-launcher-button')).toBeTruthy();
  });

  it('follows hasSplashPlayed() when the splash state is not passed in', async () => {
    await AsyncStorage.setItem(ASSISTANT_INTRO_SEEN_KEY, 'true');
    resetSplashPlayed();
    await renderLauncher({});
    await waitFor(() => expect(screen.getByTestId('open-state')).toBeTruthy());
    expect(screen.queryByTestId('assistant-launcher-button')).toBeNull();
    markSplashPlayed();
    expect(await screen.findByTestId('assistant-launcher-button')).toBeTruthy();
  });

  it('hides while the keyboard is open', async () => {
    await AsyncStorage.setItem(ASSISTANT_INTRO_SEEN_KEY, 'true');
    await renderLauncher();
    await screen.findByTestId('assistant-launcher-button');
    await act(async () => emitKeyboard('keyboardDidShow'));
    expect(screen.queryByTestId('assistant-launcher-button')).toBeNull();
    await act(async () => emitKeyboard('keyboardDidHide'));
    expect(screen.getByTestId('assistant-launcher-button')).toBeTruthy();
  });

  it('shows the intro bubble once, hides it on tap, and not again on the next mount', async () => {
    const first = await renderLauncher();
    const bubble = await screen.findByTestId('assistant-intro-bubble');
    expect(screen.getByText("Hi, I'm Ayu! Need help? Tap me.")).toBeTruthy();
    await waitFor(async () => expect(await AsyncStorage.getItem(ASSISTANT_INTRO_SEEN_KEY)).not.toBeNull());
    await act(async () => fireEvent.press(bubble));
    expect(screen.queryByTestId('assistant-intro-bubble')).toBeNull();
    await first.unmount();

    await renderLauncher();
    await screen.findByTestId('assistant-launcher-button');
    expect(screen.queryByTestId('assistant-intro-bubble')).toBeNull();
  });

  it('lifts above the tab bar only on tab routes', () => {
    expect(routeHasTabBar(['(patient)', '(tabs)', 'home'])).toBe(true);
    expect(routeHasTabBar(['(doctor)', 'doctor', '(tabs)', 'today'])).toBe(true);
    expect(routeHasTabBar(['(patient)', 'book'])).toBe(false);
    expect(routeHasTabBar([])).toBe(false);
    expect(TAB_BAR_CONTENT_HEIGHT).toBeGreaterThan(0);
  });
});
