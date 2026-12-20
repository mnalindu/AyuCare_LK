import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { sampleDirectory } from '@/config/directory.sample';
import { ASSISTANT_INTRO_SEEN_KEY, ASSISTANT_NAME_KEY, historyKey } from '@/features/assistant/persistence';
import { AssistantProvider, audienceFor, useAssistant } from '@/features/assistant/store';
import { assistantStrings } from '@/features/assistant/strings';
import { clearBranch, resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { SessionProvider, useSession } from '@/session/session';
import { tokenStore } from '@/session/tokenStore';
import type { Branch } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { makeQueryClient } from '../render';

const WATTALA = sampleDirectory.branches.find((b) => b.id === 'hemas-wattala') as Branch;
const NARAHENPITA = sampleDirectory.branches.find((b) => b.id === 'asiri-narahenpita') as Branch;

function useBoth() {
  return { assistant: useAssistant(), session: useSession() };
}

async function renderStore() {
  const client = makeQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <SessionProvider>
        <AssistantProvider>{children}</AssistantProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
  const hook = await renderHook(useBoth, { wrapper });
  await waitFor(() => expect(hook.result.current.assistant.historyReady).toBe(true));
  await waitFor(() => expect(hook.result.current.assistant.settingsReady).toBe(true));
  return hook;
}

beforeEach(async () => {
  setupMock();
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  await clearBranch();
  await tokenStore.clear();
  for (const b of sampleDirectory.branches) await tokenStore.clear(b.id);
});

describe('A1 assistant store', () => {
  it('starts closed with the default name and toggles the panel and typing state', async () => {
    const { result } = await renderStore();
    expect(result.current.assistant.isOpen).toBe(false);
    expect(result.current.assistant.assistantName).toBe('Ayu');
    expect(result.current.assistant.hasSeenIntro).toBe(false);
    expect(result.current.assistant.audience).toBe('signedOut');
    expect(result.current.assistant.branchId).toBeNull();
    await act(async () => result.current.assistant.open());
    expect(result.current.assistant.isOpen).toBe(true);
    await act(async () => result.current.assistant.setTyping(true));
    expect(result.current.assistant.isTyping).toBe(true);
    await act(async () => result.current.assistant.close());
    expect(result.current.assistant.isOpen).toBe(false);
    expect(result.current.assistant.isTyping).toBe(false);
  });

  it('validates and persists the name and the intro flag', async () => {
    const first = await renderStore();
    let outcome: ReturnType<typeof first.result.current.assistant.setAssistantName> | undefined;
    await act(async () => {
      outcome = first.result.current.assistant.setAssistantName('Ayu2!');
    });
    expect(outcome).toEqual({ ok: false, error: assistantStrings.name.invalidChars });
    expect(first.result.current.assistant.assistantName).toBe('Ayu');
    await act(async () => {
      outcome = first.result.current.assistant.setAssistantName('  Nila ');
    });
    expect(outcome).toEqual({ ok: true, name: 'Nila' });
    expect(first.result.current.assistant.assistantName).toBe('Nila');
    await act(async () => first.result.current.assistant.markIntroSeen());
    await waitFor(async () => expect(await AsyncStorage.getItem(ASSISTANT_NAME_KEY)).toBe('Nila'));
    await waitFor(async () => expect(await AsyncStorage.getItem(ASSISTANT_INTRO_SEEN_KEY)).toBe('true'));
    await first.unmount();

    const second = await renderStore();
    expect(second.result.current.assistant.assistantName).toBe('Nila');
    expect(second.result.current.assistant.hasSeenIntro).toBe(true);
  });

  it('round-trips chat history and clears it', async () => {
    await selectBranch(WATTALA);
    const first = await renderStore();
    await act(async () => {
      first.result.current.assistant.addMessage({ role: 'user', text: 'How do I book?' });
      first.result.current.assistant.addMessage({ role: 'assistant', text: 'Tap Book.', kind: 'text', chips: ['My queue'] });
    });
    const key = historyKey(WATTALA.id, null);
    await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem(key)) ?? '[]')).toHaveLength(2));
    await first.unmount();

    const second = await renderStore();
    expect(second.result.current.assistant.messages.map((m) => m.text)).toEqual(['How do I book?', 'Tap Book.']);
    expect(second.result.current.assistant.messages[1]?.chips).toEqual(['My queue']);
    await act(async () => second.result.current.assistant.clearChat());
    expect(second.result.current.assistant.messages).toEqual([]);
    await waitFor(async () => expect(await AsyncStorage.getItem(key)).toBeNull());
  });

  it('keeps only the last 50 messages', async () => {
    const { result } = await renderStore();
    await act(async () => {
      for (let i = 0; i < 55; i += 1) result.current.assistant.addMessage({ role: 'user', text: `q${i}` });
    });
    expect(result.current.assistant.messages).toHaveLength(50);
    expect(result.current.assistant.messages[0]?.text).toBe('q5');
    const key = historyKey(null, null);
    await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem(key)) ?? '[]')).toHaveLength(50));
  });

  it('keeps separate histories per branch and per user', async () => {
    await selectBranch(WATTALA);
    await signInAs('PATIENT');
    const { result } = await renderStore();
    await waitFor(() => expect(result.current.assistant.audience).toBe('patient'));
    expect(result.current.assistant.branchId).toBe(WATTALA.id);
    await act(async () => {
      result.current.assistant.addMessage({ role: 'user', text: 'patient at wattala' });
    });
    const userId = result.current.session.user?.id ?? '';
    const patientKey = historyKey(WATTALA.id, userId);
    await waitFor(async () => expect(await AsyncStorage.getItem(patientKey)).not.toBeNull());

    // Signing out shows the guest history of the same branch.
    await act(async () => {
      await result.current.session.signOut();
    });
    await waitFor(() => expect(result.current.assistant.audience).toBe('signedOut'));
    await waitFor(() => expect(result.current.assistant.historyReady).toBe(true));
    expect(result.current.assistant.messages).toEqual([]);
    await act(async () => {
      result.current.assistant.addMessage({ role: 'user', text: 'guest at wattala' });
    });
    await waitFor(async () => expect(await AsyncStorage.getItem(historyKey(WATTALA.id, null))).not.toBeNull());

    // Switching branch shows that branch's own history.
    await act(async () => {
      await selectBranch(NARAHENPITA);
    });
    await waitFor(() => expect(result.current.assistant.branchId).toBe(NARAHENPITA.id));
    await waitFor(() => expect(result.current.assistant.historyReady).toBe(true));
    expect(result.current.assistant.messages).toEqual([]);

    // Back to Wattala as guest: only the guest message, never the patient's.
    await act(async () => {
      await selectBranch(WATTALA);
    });
    await waitFor(() => expect(result.current.assistant.messages.map((m) => m.text)).toEqual(['guest at wattala']));
    expect(JSON.parse((await AsyncStorage.getItem(patientKey)) ?? '[]')).toHaveLength(1);
  });

  it('maps session state to an audience', () => {
    expect(audienceFor('signedIn', 'PATIENT')).toBe('patient');
    expect(audienceFor('signedIn', 'DOCTOR')).toBe('signedOut');
    expect(audienceFor('signedOut', 'PATIENT')).toBe('signedOut');
    expect(audienceFor('loading', null)).toBe('signedOut');
  });
});
