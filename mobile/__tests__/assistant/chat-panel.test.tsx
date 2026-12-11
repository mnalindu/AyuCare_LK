import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AccessibilityInfo, BackHandler, Linking, Pressable, Text, type NativeEventSubscription } from 'react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useSegments: () => [],
  useIsFocused: () => true,
}));

import { sampleDirectory } from '@/config/directory.sample';
import { markSplashPlayed } from '@/components/brand';
import { AssistantLauncher, ChatPanel } from '@/components/assistant';
import { EMERGENCY_TEXT } from '@/features/assistant/brain';
import { ASSISTANT_INTRO_SEEN_KEY } from '@/features/assistant/persistence';
import { AssistantProvider, useAssistant } from '@/features/assistant/store';
import type { AssistantBrain, BrainContext, BrainResult } from '@/features/assistant/types';
import { clearBranch, resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { tokenStore } from '@/session/tokenStore';
import type { Branch } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const WATTALA = sampleDirectory.branches.find((b) => b.id === 'hemas-wattala') as Branch;
const WELCOME = "Hi, I'm Ayu, your AyuCare helper. Ask me about appointments, your queue, or how to use the app.";

function reply(text: string, extra: Partial<BrainResult> = {}): BrainResult {
  return { text, kind: 'text', intent: { type: 'knowledge', id: 'test', confidence: 1 }, ...extra };
}

/** Brain whose answers the test controls. */
function stubBrain(make: (input: string) => BrainResult = () => reply('Stub answer')) {
  const calls: { input: string; context: BrainContext }[] = [];
  const brain: AssistantBrain = {
    reply: jest.fn(async (input: string, context: BrainContext) => {
      calls.push({ input, context });
      return make(input);
    }),
  };
  return { brain, calls };
}

function Harness() {
  const { isOpen, open } = useAssistant();
  return (
    <>
      <Pressable testID="open-chat" onPress={open} />
      <Text testID="open-state">{isOpen ? 'open' : 'closed'}</Text>
    </>
  );
}

async function renderPanel(brain?: AssistantBrain) {
  const result = await renderWithProviders(
    <AssistantProvider>
      <Harness />
      <ChatPanel brain={brain} typingDelay={() => 0} />
    </AssistantProvider>,
  );
  await act(async () => fireEvent.press(screen.getByTestId('open-chat')));
  await screen.findByText(WELCOME);
  return result;
}

async function sendText(text: string) {
  await act(async () => fireEvent.changeText(screen.getByTestId('chat-input'), text));
  await act(async () => fireEvent.press(screen.getByTestId('chat-send')));
}

function userTexts(): string[] {
  return screen.getAllByTestId('chat-message-user').map((node) => String(within(node).getAllByText(/.+/)[0]?.props.children));
}

type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
let backHandlers: BackListener[] = [];

function pressBack(): boolean | null | undefined {
  const handler = backHandlers[backHandlers.length - 1];
  if (!handler) throw new Error('no back handler');
  return handler({} as Parameters<BackListener>[0]);
}

beforeEach(async () => {
  setupMock();
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  await AsyncStorage.setItem(ASSISTANT_INTRO_SEEN_KEY, 'true');
  await clearBranch();
  await tokenStore.clear();
  for (const b of sampleDirectory.branches) await tokenStore.clear(b.id);
  markSplashPlayed();
  backHandlers = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    backHandlers.push(handler);
    return {
      remove: () => {
        backHandlers = backHandlers.filter((h) => h !== handler);
      },
    } as NativeEventSubscription;
  });
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('A5 chat panel', () => {
  it('shows the welcome message with signed-out topic chips, a frosted header and the subtitle', async () => {
    await renderPanel(stubBrain().brain);
    expect(screen.getByTestId('chat-header-name').props.children).toBe('Ayu');
    expect(screen.getByText('Here to help with AyuCare')).toBeTruthy();
    for (const chip of ['Choose hospital', 'How to sign in', 'What is AyuCare']) {
      expect(screen.getByTestId(`chat-chip-${chip}`)).toBeTruthy();
      expect(screen.getByTestId(`chat-quick-${chip}`)).toBeTruthy();
    }
  });

  it('shows patient chips when a patient is signed in', async () => {
    await selectBranch(WATTALA);
    await signInAs('PATIENT');
    await renderPanel(stubBrain().brain);
    for (const chip of ['Book appointment', 'My next appointment', 'My queue']) {
      expect(await screen.findByTestId(`chat-chip-${chip}`)).toBeTruthy();
    }
  });

  it('send flow: user bubble, typing indicator, then the assistant reply (announced)', async () => {
    let resolve: (r: BrainResult) => void = () => undefined;
    const brain: AssistantBrain = {
      reply: jest.fn(
        () =>
          new Promise<BrainResult>((r) => {
            resolve = r;
          }),
      ),
    };
    await renderPanel(brain);
    expect(screen.getByTestId('chat-send').props.accessibilityState?.disabled).toBe(true);
    await sendText('  How do I book?  ');
    expect(userTexts()).toEqual(['How do I book?']);
    expect(screen.getByTestId('chat-typing')).toBeTruthy();
    expect(screen.getByTestId('chat-input').props.value).toBe('');

    const context = (brain.reply as jest.Mock).mock.calls[0][1] as BrainContext;
    expect(context.audience).toBe('signedOut');
    expect(context.assistantName).toBe('Ayu');
    expect(context.live?.online).toBe(true);
    expect(context.live?.queryClient).toBeTruthy();

    await act(async () => resolve(reply('Open Book from the home screen.')));
    expect(await screen.findByText('Open Book from the home screen.')).toBeTruthy();
    expect(screen.queryByTestId('chat-typing')).toBeNull();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Open Book from the home screen.');
  });

  it('limits the input to 500 characters', async () => {
    await renderPanel(stubBrain().brain);
    expect(screen.getByTestId('chat-input').props.maxLength).toBe(500);
    expect(screen.getByTestId('chat-input').props.multiline).toBe(true);
  });

  it('chips send their text', async () => {
    const { brain, calls } = stubBrain();
    await renderPanel(brain);
    await act(async () => fireEvent.press(screen.getByTestId('chat-chip-What is AyuCare')));
    await screen.findByText('Stub answer');
    expect(calls[0]?.input).toBe('What is AyuCare');
    await act(async () => fireEvent.press(screen.getByTestId('chat-quick-Choose hospital')));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]?.input).toBe('Choose hospital');
    await waitFor(() => expect(userTexts()).toEqual(['What is AyuCare', 'Choose hospital']));
  });

  it('action buttons navigate with the router and close the panel', async () => {
    const { brain } = stubBrain((input) =>
      input === 'next'
        ? reply('Your next appointment.', { kind: 'card', actions: [{ label: 'View appointment', route: '/appointment/[id]', params: { id: 'a-1' } }] })
        : reply('Booking help.', { actions: [{ label: 'Open booking', route: '/book' }] }),
    );
    await renderPanel(brain);
    await sendText('book');
    await act(async () => fireEvent.press(await screen.findByTestId('chat-action-Open booking')));
    expect(router.push).toHaveBeenCalledWith('/book');
    expect(screen.getByTestId('open-state').props.children).toBe('closed');

    await act(async () => fireEvent.press(screen.getByTestId('open-chat')));
    await sendText('next');
    await act(async () => fireEvent.press(await screen.findByTestId('chat-action-View appointment')));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/appointment/[id]', params: { id: 'a-1' } });
    expect(screen.getByTestId('open-state').props.children).toBe('closed');
  });

  it('rename updates the header and the greeting, and rejects invalid names', async () => {
    await renderPanel();
    await act(async () => fireEvent.press(screen.getByTestId('chat-menu-button')));
    await act(async () => fireEvent.press(screen.getByTestId('chat-menu-rename')));
    const input = screen.getByTestId('chat-rename-input');

    await act(async () => fireEvent.changeText(input, 'R2D2'));
    await act(async () => fireEvent.press(screen.getByTestId('chat-rename-save')));
    expect(screen.getByText("Please use letters, spaces, hyphens (-) or apostrophes (') only.")).toBeTruthy();

    await act(async () => fireEvent.changeText(screen.getByTestId('chat-rename-input'), '  Nila '));
    await act(async () => fireEvent.press(screen.getByTestId('chat-rename-save')));
    expect(screen.queryByTestId('chat-rename-sheet')).toBeNull();
    expect(screen.getByTestId('chat-header-name').props.children).toBe('Nila');
    expect(screen.getByText("Nice to meet you! I'm Nila now.")).toBeTruthy();

    await sendText('hi');
    expect(await screen.findByText("Hi! I'm Nila. Ask me about appointments, your queue, or how to use the app.")).toBeTruthy();
  });

  it('clear chat asks first, then removes the messages and shows the welcome again', async () => {
    await renderPanel(stubBrain().brain);
    await sendText('question one');
    await screen.findByText('Stub answer');
    await act(async () => fireEvent.press(screen.getByTestId('chat-menu-button')));
    await act(async () => fireEvent.press(screen.getByTestId('chat-menu-clear')));
    expect(screen.getByText('Clear chat?')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByTestId('confirm-sheet-confirm')));
    await waitFor(() => expect(screen.queryByText('Stub answer')).toBeNull());
    expect(screen.queryAllByTestId('chat-message-user')).toHaveLength(0);
    expect(await screen.findByText(WELCOME)).toBeTruthy();
  });

  it('about explains the assistant and that it works offline', async () => {
    await renderPanel(stubBrain().brain);
    await act(async () => fireEvent.press(screen.getByTestId('chat-menu-button')));
    await act(async () => fireEvent.press(screen.getByTestId('chat-menu-about')));
    expect(screen.getByText(/does not give medical advice/)).toBeTruthy();
    expect(screen.getByText(/works offline/)).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByTestId('chat-about-close')));
    expect(screen.queryByTestId('chat-about-sheet')).toBeNull();
  });

  it('an emergency message shows Call 1990 in the danger style and opens the dialer', async () => {
    await renderPanel();
    await sendText('my father has chest pain');
    expect(await screen.findByText(EMERGENCY_TEXT)).toBeTruthy();
    const call = screen.getByTestId('chat-call-button');
    expect(within(call).getByText('Call 1990')).toBeTruthy();
    await act(async () => fireEvent.press(call));
    expect(Linking.openURL).toHaveBeenCalledWith('tel:1990');
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByTestId('open-state').props.children).toBe('open');
  });

  it('Android back closes the menu first, then the panel', async () => {
    await renderPanel(stubBrain().brain);
    await act(async () => fireEvent.press(screen.getByTestId('chat-menu-button')));
    expect(screen.getByTestId('chat-menu')).toBeTruthy();
    expect(backHandlers.length).toBeGreaterThan(0);
    let handled: boolean | null | undefined;
    await act(async () => {
      handled = pressBack();
    });
    expect(handled).toBe(true);
    expect(screen.queryByTestId('chat-menu')).toBeNull();
    expect(screen.getByTestId('open-state').props.children).toBe('open');
    await act(async () => {
      pressBack();
    });
    expect(screen.getByTestId('open-state').props.children).toBe('closed');
    await waitFor(() => expect(screen.queryByTestId('chat-panel')).toBeNull());
    expect(backHandlers).toHaveLength(0);
  });

  it('the close button closes the panel', async () => {
    await renderPanel(stubBrain().brain);
    await act(async () => fireEvent.press(screen.getByTestId('chat-close')));
    expect(screen.getByTestId('open-state').props.children).toBe('closed');
  });

  it('the launcher opens the panel it renders', async () => {
    await renderWithProviders(
      <AssistantProvider>
        <AssistantLauncher splashVisible={false} />
      </AssistantProvider>,
    );
    await act(async () => fireEvent.press(await screen.findByLabelText('Open help assistant Ayu')));
    expect(await screen.findByText(WELCOME)).toBeTruthy();
    expect(screen.getByTestId('chat-panel')).toBeTruthy();
    expect(screen.queryByTestId('assistant-launcher-button')).toBeNull();
    await act(async () => fireEvent.press(screen.getByTestId('chat-close')));
    expect(await screen.findByTestId('assistant-launcher-button')).toBeTruthy();
  });
});
