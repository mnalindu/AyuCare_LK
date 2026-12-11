import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  ASSISTANT_INTRO_SEEN_KEY,
  ASSISTANT_NAME_KEY,
  DEFAULT_ASSISTANT_NAME,
  HISTORY_LIMIT,
  capHistory,
  historyKey,
  loadAssistantName,
  loadHistory,
  loadIntroSeen,
  parseHistory,
  saveAssistantName,
  saveHistory,
  saveIntroSeen,
  validateAssistantName,
} from '@/features/assistant/persistence';
import { assistantStrings } from '@/features/assistant/strings';
import type { ChatMessage } from '@/features/assistant/types';

function msg(i: number, extra: Partial<ChatMessage> = {}): ChatMessage {
  return { id: `m${i}`, role: i % 2 ? 'assistant' : 'user', text: `message ${i}`, createdAt: new Date(2026, 0, 1, 0, i).toISOString(), ...extra };
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('A1 name validation', () => {
  it.each([
    ['Ayu', 'Ayu'],
    ['  Nila  ', 'Nila'],
    ["Mary-Ann O'Neil", "Mary-Ann O'Neil"],
    ['Dr   Helper', 'Dr Helper'],
    ['අයු', 'අයු'],
    ['abcdefghijklmnopqrst', 'abcdefghijklmnopqrst'],
  ])('accepts %p', (input, expected) => {
    expect(validateAssistantName(input)).toEqual({ ok: true, name: expected });
  });

  it('rejects empty names', () => {
    expect(validateAssistantName('')).toEqual({ ok: false, error: assistantStrings.name.empty });
    expect(validateAssistantName('    ')).toEqual({ ok: false, error: assistantStrings.name.empty });
  });

  it('rejects names over 20 characters', () => {
    expect(validateAssistantName('abcdefghijklmnopqrstu')).toEqual({ ok: false, error: assistantStrings.name.tooLong });
  });

  it.each(['Ayu2', 'R2-D2', 'hi!', 'a_b', 'name@x', '<b>', "--'", '😀'])('rejects %p', (input) => {
    expect(validateAssistantName(input)).toEqual({ ok: false, error: assistantStrings.name.invalidChars });
  });
});

describe('A1 history helpers', () => {
  it('caps history at the newest 50 messages', () => {
    const many = Array.from({ length: 60 }, (_, i) => msg(i));
    const capped = capHistory(many);
    expect(HISTORY_LIMIT).toBe(50);
    expect(capped).toHaveLength(50);
    expect(capped[0]?.id).toBe('m10');
    expect(capped[49]?.id).toBe('m59');
    expect(capHistory(many.slice(0, 3))).toHaveLength(3);
  });

  it('builds per-branch and per-user keys', () => {
    expect(historyKey('hemas-wattala', 'u-1')).toBe('ayucare.assistant.history.hemas-wattala.u-1');
    expect(historyKey('hemas-wattala', null)).toBe('ayucare.assistant.history.hemas-wattala.guest');
    expect(historyKey(null, null)).toBe('ayucare.assistant.history.none.guest');
    expect(historyKey('a/b', 'x y')).toBe('ayucare.assistant.history.a_b.x_y');
    expect(historyKey('b1', 'u')).not.toBe(historyKey('b2', 'u'));
  });

  it('drops malformed stored data instead of throwing', () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory('not json')).toEqual([]);
    expect(parseHistory('{"a":1}')).toEqual([]);
    expect(parseHistory(JSON.stringify([msg(1), { id: 2 }, null, { ...msg(2), role: 'system' }]))).toEqual([msg(1)]);
  });
});

describe('A1 persistence round-trip', () => {
  it('saves and loads history with actions, chips and kind, capped at 50', async () => {
    const key = historyKey('hemas-wattala', 'u-1');
    const rich = msg(99, { actions: [{ label: 'Open booking', route: '/book', params: { doctorId: 'doc-1' } }], chips: ['My queue'], kind: 'card' });
    const list = [...Array.from({ length: 55 }, (_, i) => msg(i)), rich];
    await saveHistory(key, list);
    const loaded = await loadHistory(key);
    expect(loaded).toHaveLength(50);
    expect(loaded[49]).toEqual(rich);
    await saveHistory(key, []);
    expect(await AsyncStorage.getItem(key)).toBeNull();
  });

  it('defaults the name to Ayu and keeps a saved valid name', async () => {
    expect(await loadAssistantName()).toBe(DEFAULT_ASSISTANT_NAME);
    expect(DEFAULT_ASSISTANT_NAME).toBe('Ayu');
    await saveAssistantName('Nila');
    expect(await AsyncStorage.getItem(ASSISTANT_NAME_KEY)).toBe('Nila');
    expect(await loadAssistantName()).toBe('Nila');
    await AsyncStorage.setItem(ASSISTANT_NAME_KEY, 'bad!name');
    expect(await loadAssistantName()).toBe('Ayu');
  });

  it('stores the intro flag', async () => {
    expect(await loadIntroSeen()).toBe(false);
    await saveIntroSeen();
    expect(await AsyncStorage.getItem(ASSISTANT_INTRO_SEEN_KEY)).toBe('true');
    expect(await loadIntroSeen()).toBe(true);
  });

  it('survives storage failures', async () => {
    const get = jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    const set = jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(loadHistory('k')).resolves.toEqual([]);
    await expect(saveHistory('k', [msg(1)])).resolves.toBeUndefined();
    get.mockRestore();
    set.mockRestore();
  });
});
