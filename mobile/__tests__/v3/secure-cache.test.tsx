import AsyncStorage from '@react-native-async-storage/async-storage';
import { dehydrate, QueryClient } from '@tanstack/react-query';
import { persistQueryClientRestore, persistQueryClientSave } from '@tanstack/react-query-persist-client';
import { act, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { useEffect } from 'react';
import { Text } from 'react-native';

import { api } from '@/api';
import { apiFetch } from '@/api/client';
import { mockApi } from '@/api/mock';
import { queryKeys } from '@/api/queryKeys';
import { sampleDirectory } from '@/config/directory.sample';
import { historyKey, loadHistory, removePlainHistories, saveHistory } from '@/features/assistant/persistence';
import {
  CACHE_KEY,
  CACHE_MAX_AGE_MS,
  clearPersistedCache,
  ENCRYPTED_CACHE_KEY,
  flushPersistedCache,
  queryPersister,
  shouldPersistQuery,
} from '@/lib/queryClient';
import { allowCacheKey, CACHE_SECRET_NAME, destroyCacheKey, forgetCacheSecretForTests } from '@/lib/secureCache';
import { resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { useSession } from '@/session/session';
import { sessionKeys, tokenStore } from '@/session/tokenStore';
import type { Branch } from '@/types';

import { FIXED_NOW, setupMock, signInAs } from '../helpers';
import { makeQueryClient, renderWithProviders } from '../render';

const WATTALA = sampleDirectory.branches.find((b) => b.id === 'hemas-wattala') as Branch;
const NARAHENPITA = sampleDirectory.branches.find((b) => b.id === 'asiri-narahenpita') as Branch;
const DIAGNOSIS = 'Type 2 diabetes mellitus';
const profileKey = queryKeys.patient.profile(WATTALA.id);
const visitsKey = ['patient', WATTALA.id, 'visits'];

/** Every text AsyncStorage holds now, as one string. */
async function plainStorage(): Promise<string> {
  const keys = await AsyncStorage.getAllKeys();
  const values = await Promise.all(keys.map((k) => AsyncStorage.getItem(k)));
  return [...keys, ...values].join('\n');
}

async function fillClient(client: QueryClient) {
  const profile = await mockApi.patient.getProfile();
  client.setQueryData(profileKey, profile);
  client.setQueryData(visitsKey, [{ id: 'v1', diagnosis: DIAGNOSIS }]);
  return profile;
}

async function saveNow(client: QueryClient): Promise<void> {
  await persistQueryClientSave({
    queryClient: client,
    persister: queryPersister,
    dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
  });
  await flushPersistedCache();
}

/** A new app start: nothing in memory, only what the phone kept. */
async function startAgain(): Promise<QueryClient> {
  forgetCacheSecretForTests();
  const client = makeQueryClient();
  await persistQueryClientRestore({ queryClient: client, persister: queryPersister, maxAge: CACHE_MAX_AGE_MS });
  return client;
}

type Session = ReturnType<typeof useSession>;
function SessionProbe({ onChange }: { onChange: (s: Session) => void }) {
  const session = useSession();
  useEffect(() => onChange(session), [onChange, session]);
  return <Text>{session.status}</Text>;
}

async function renderSession(client = makeQueryClient()) {
  const ref: { current: Session | null } = { current: null };
  const onChange = (s: Session) => {
    ref.current = s;
  };
  await renderWithProviders(<SessionProbe onChange={onChange} />, client);
  return { client, session: () => ref.current as Session };
}

beforeEach(async () => {
  setupMock();
  resetBranchStoreForTests();
  await clearPersistedCache();
  await AsyncStorage.clear();
  await selectBranch(WATTALA);
  await tokenStore.clear();
  allowCacheKey();
});

afterEach(() => jest.restoreAllMocks());

describe('S02 saved query cache', () => {
  it('never stores patient names, numbers or diagnoses as plain text', async () => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    const profile = await fillClient(client);
    await saveNow(client);

    expect(await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)).not.toBeNull();
    const stored = await plainStorage();
    for (const secret of [profile.fullName, profile.patientNumber, profile.phone, profile.dateOfBirth, DIAGNOSIS, 'diagnosis']) {
      expect(stored).not.toContain(secret);
    }
  });

  it('gives the saved data back after a restart', async () => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    const profile = await fillClient(client);
    await saveNow(client);
    const next = await startAgain();
    expect(next.getQueryData(profileKey)).toEqual(profile);
    expect(next.getQueryData(visitsKey)).toEqual([{ id: 'v1', diagnosis: DIAGNOSIS }]);
  });

  it('uses a new nonce for every write', async () => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    await fillClient(client);
    await saveNow(client);
    const first = (await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)) ?? '';
    await saveNow(client);
    const second = (await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)) ?? '';
    expect(first).not.toBe('');
    expect(second.slice(0, 16)).not.toBe(first.slice(0, 16));
  });

  it('keeps the cache key only in SecureStore', async () => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    await fillClient(client);
    await saveNow(client);
    const secret = (await SecureStore.getItemAsync(CACHE_SECRET_NAME)) ?? '';
    expect(Buffer.from(secret, 'base64')).toHaveLength(32);
    expect(await plainStorage()).not.toContain(secret);
  });

  it('starts empty when the cache key is missing', async () => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    await fillClient(client);
    await saveNow(client);
    await SecureStore.deleteItemAsync(CACHE_SECRET_NAME);
    const next = await startAgain();
    expect(dehydrate(next).queries).toHaveLength(0);
    expect(await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)).toBeNull();
    // The app can save again afterwards.
    await fillClient(next);
    await saveNow(next);
    expect((await startAgain()).getQueryData(profileKey)).toBeDefined();
  });

  it.each<[string, (s: string) => string]>([
    ['cut off', (s) => s.slice(0, 40)],
    ['changed', (s) => `${s.slice(0, 60)}${s[60] === 'A' ? 'B' : 'A'}${s.slice(61)}`],
    ['not a cache', () => '{"clientState":{"queries":[]}}'],
    ['empty', () => ''],
  ])('starts empty when the saved cache is damaged (%s)', async (_name, damage) => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    await fillClient(client);
    await saveNow(client);
    const good = (await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)) ?? '';
    await AsyncStorage.setItem(ENCRYPTED_CACHE_KEY, damage(good));
    const next = await startAgain();
    expect(dehydrate(next).queries).toHaveLength(0);
  });

  it('starts empty when the cache key itself is damaged', async () => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    await fillClient(client);
    await saveNow(client);
    await SecureStore.setItemAsync(CACHE_SECRET_NAME, 'broken');
    expect(dehydrate(await startAgain()).queries).toHaveLength(0);
  });

  it('refuses a cache of another account or another branch', async () => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    await fillClient(client);
    await saveNow(client);
    const file = (await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)) ?? '';

    const user = tokenStore.getUser();
    if (!user) throw new Error('expected a user');
    await tokenStore.save({ accessToken: 'a', refreshToken: 'r' }, { ...user, id: 'someone-else' });
    expect(dehydrate(await startAgain()).queries).toHaveLength(0);

    await AsyncStorage.setItem(ENCRYPTED_CACHE_KEY, file);
    await selectBranch(NARAHENPITA);
    await tokenStore.save({ accessToken: 'a', refreshToken: 'r' }, user);
    expect(dehydrate(await startAgain()).queries).toHaveLength(0);
    await tokenStore.clear();
  });

  it('throws away a cache older than 24 hours', async () => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    await fillClient(client);
    await saveNow(client);
    jest.setSystemTime(FIXED_NOW.getTime() + CACHE_MAX_AGE_MS + 1000);
    expect(dehydrate(await startAgain()).queries).toHaveLength(0);
    expect(await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)).toBeNull();
  });

  it('does not keep an old record alive by saving it again', async () => {
    await signInAs('PATIENT');
    const client = makeQueryClient();
    await fillClient(client);
    await saveNow(client);
    // The app is opened again after 23 hours without internet, and once more 2 hours later.
    jest.setSystemTime(FIXED_NOW.getTime() + 23 * 3600_000);
    const second = await startAgain();
    expect(second.getQueryData(visitsKey)).toBeDefined();
    await saveNow(second);
    jest.setSystemTime(FIXED_NOW.getTime() + 25 * 3600_000);
    const third = await startAgain();
    expect(third.getQueryData(visitsKey)).toBeUndefined();
    // Still open in memory: not written to the phone again either.
    await saveNow(second);
    expect(shouldPersistQuery(second.getQueryCache().getAll()[0] as Parameters<typeof shouldPersistQuery>[0])).toBe(false);
  });

  it('saves nothing while signed out', async () => {
    const client = makeQueryClient();
    client.setQueryData(visitsKey, [{ diagnosis: DIAGNOSIS }]);
    await saveNow(client);
    expect(await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)).toBeNull();
    expect(await SecureStore.getItemAsync(CACHE_SECRET_NAME)).toBeNull();
  });

  it('does not save data of another branch', () => {
    const state = { status: 'success', dataUpdatedAt: Date.now() };
    expect(shouldPersistQuery({ queryKey: ['patient', WATTALA.id, 'x'], state })).toBe(true);
    expect(shouldPersistQuery({ queryKey: ['patient', NARAHENPITA.id, 'x'], state })).toBe(false);
    expect(shouldPersistQuery({ queryKey: ['patient', WATTALA.id, 'x'], state: { ...state, status: 'error' } })).toBe(false);
  });

  it('deletes the old plain cache ayucare.queryCache.v1 on the first start', async () => {
    expect(CACHE_KEY).toBe('ayucare.queryCache.v1');
    const old = new QueryClient();
    old.setQueryData(profileKey, { fullName: 'Old Plain Name' });
    const oldFile = JSON.stringify({ timestamp: Date.now(), buster: '', clientState: dehydrate(old) });
    for (const signedIn of [false, true]) {
      if (signedIn) await signInAs('PATIENT');
      await AsyncStorage.setItem(CACHE_KEY, oldFile);
      const next = await startAgain();
      expect(await AsyncStorage.getItem(CACHE_KEY)).toBeNull();
      expect(next.getQueryData(profileKey)).toBeUndefined();
    }
    old.clear();
  });
});

describe('S02 sign-out and branch switch', () => {
  async function signedInWithCache() {
    const view = await renderSession();
    await waitFor(() => expect(screen.getByText('signedOut')).toBeTruthy());
    await act(async () => view.session().signInDemo());
    await fillClient(view.client);
    await saveNow(view.client);
    expect(await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)).not.toBeNull();
    return view;
  }

  const ways: [string, (s: Session) => Promise<void>][] = [
    ['sign-out', (s) => s.signOut()],
    ['branch switch', (s) => s.switchBranch(NARAHENPITA)],
  ];

  it.each(ways)('%s deletes the encrypted cache and its key', async (_name, leave) => {
    const { client, session } = await signedInWithCache();
    await act(async () => leave(session()));
    expect(screen.getByText('signedOut')).toBeTruthy();
    expect(await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)).toBeNull();
    expect(await SecureStore.getItemAsync(CACHE_SECRET_NAME)).toBeNull();
    expect(dehydrate(client).queries).toHaveLength(0);
  });

  it('sign-out while a save is running leaves nothing behind', async () => {
    const { client, session } = await signedInWithCache();
    const save = saveNow(client);
    await act(async () => session().signOut());
    await save;
    await flushPersistedCache();
    expect(await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)).toBeNull();
    expect(await SecureStore.getItemAsync(CACHE_SECRET_NAME)).toBeNull();
  });

  it('makes a new key for every sign-in', async () => {
    const { client, session } = await signedInWithCache();
    const first = await SecureStore.getItemAsync(CACHE_SECRET_NAME);
    await act(async () => session().signOut());
    await act(async () => session().signInDemo());
    await fillClient(client);
    await saveNow(client);
    const second = await SecureStore.getItemAsync(CACHE_SECRET_NAME);
    expect(second).not.toBeNull();
    expect(second).not.toBe(first);
  });

  it.each(ways)('%s cancels running requests', async (_name, leave) => {
    const { client, session } = await signedInWithCache();
    let signal: AbortSignal | undefined;
    jest.spyOn(global, 'fetch').mockImplementation((_url, init) => {
      signal = init?.signal ?? undefined;
      return new Promise((_resolve, reject) => signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    });
    const onSuccess = jest.fn();
    const query = client
      .fetchQuery({ queryKey: ['patient', WATTALA.id, 'labs'], queryFn: () => apiFetch('/me/visits') })
      .then(onSuccess, () => undefined);
    await waitFor(() => expect(signal).toBeDefined());
    await act(async () => leave(session()));
    expect(signal?.aborted).toBe(true);
    await query;
    expect(onSuccess).not.toHaveBeenCalled();
    expect(dehydrate(client).queries).toHaveLength(0);
  });

  it.each(ways)('%s removes the saved session and cache before the server answers', async (_name, leave) => {
    const { session } = await signedInWithCache();
    const branch = sessionKeys(WATTALA.id);
    let answer: () => void = () => undefined;
    const logout = jest.spyOn(api.auth, 'logout').mockImplementation(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    let done: Promise<void> = Promise.resolve();
    await act(async () => {
      done = leave(session());
    });
    await waitFor(() => expect(logout).toHaveBeenCalled());
    for (const key of Object.values(branch)) expect(await SecureStore.getItemAsync(key)).toBeNull();
    expect(await AsyncStorage.getItem(ENCRYPTED_CACHE_KEY)).toBeNull();
    expect(await SecureStore.getItemAsync(CACHE_SECRET_NAME)).toBeNull();
    await act(async () => {
      answer();
      await done;
    });
    expect(screen.getByText('signedOut')).toBeTruthy();
  });

  it('makes a new key even when the phone could not delete the old one', async () => {
    const { client, session } = await signedInWithCache();
    const first = await SecureStore.getItemAsync(CACHE_SECRET_NAME);
    const remove = jest.mocked(SecureStore.deleteItemAsync);
    const original = remove.getMockImplementation();
    if (!original) throw new Error('expected the SecureStore mock');
    remove.mockImplementation(async (key) => {
      if (key === CACHE_SECRET_NAME) throw new Error('keystore');
      return original(key);
    });
    try {
      await act(async () => session().signOut());
      await act(async () => session().signInDemo());
      await fillClient(client);
      await saveNow(client);
      const second = await SecureStore.getItemAsync(CACHE_SECRET_NAME);
      expect(second).not.toBe(first);
    } finally {
      remove.mockImplementation(original);
    }
  });

  it('a token refresh that is still being saved does not survive sign-out', async () => {
    await signInAs('PATIENT');
    const write = jest.mocked(SecureStore.setItemAsync);
    const original = write.getMockImplementation();
    if (!original) throw new Error('expected the SecureStore mock');
    write.mockImplementation(async (key, value) => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return original(key, value);
    });
    try {
      await Promise.all([tokenStore.saveTokens({ accessToken: 'new-a', refreshToken: 'new-r' }), tokenStore.clear()]);
      for (const key of Object.values(sessionKeys(WATTALA.id))) expect(await SecureStore.getItemAsync(key)).toBeNull();
    } finally {
      write.mockImplementation(original);
    }
  });

  it('drops an answer that arrives while signing out', async () => {
    const { session } = await signedInWithCache();
    let finishBody: (text: string) => void = () => undefined;
    const body = new Promise<string>((resolve) => {
      finishBody = resolve;
    });
    const text = jest.fn(() => body);
    jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, status: 200, text } as unknown as Response);
    const answer = apiFetch('/me/visits').then(
      () => 'used',
      () => 'dropped',
    );
    await waitFor(() => expect(text).toHaveBeenCalled());
    await act(async () => session().signOut());
    finishBody('[{"diagnosis":"late"}]');
    expect(await answer).toBe('dropped');
  });
});

describe('S02 hospital changed while signing in', () => {
  it.each(['login', 'me'] as const)('does not sign in to the new hospital when it changes during %s', async (step) => {
    const { session } = await renderSession();
    await waitFor(() => expect(screen.getByText('signedOut')).toBeTruthy());
    const result = await mockApi.auth.demoLogin();
    let answer: () => void = () => undefined;
    const wait = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const login = jest.spyOn(api.auth, 'login').mockImplementation(async () => {
      if (step === 'login') await wait;
      return result;
    });
    const me = jest.spyOn(api.auth, 'me').mockImplementation(async () => {
      if (step === 'me') await wait;
      return result.user;
    });
    let outcome: Promise<string> = Promise.resolve('');
    await act(async () => {
      outcome = session()
        .signIn({ email: 'a@example.com', password: 'any-password-1' })
        .then(
          () => 'signed in',
          () => 'stopped',
        );
    });
    await waitFor(() => expect(step === 'login' ? login : me).toHaveBeenCalled());
    await act(async () => selectBranch(NARAHENPITA));
    await act(async () => {
      answer();
      await outcome;
    });
    expect(await outcome).toBe('stopped');
    expect(screen.getByText('signedOut')).toBeTruthy();
    expect(tokenStore.getAccessToken()).toBeNull();
    for (const b of [WATTALA, NARAHENPITA]) {
      for (const key of Object.values(sessionKeys(b.id))) expect(await SecureStore.getItemAsync(key)).toBeNull();
    }
  });

  it('cancels requests of the old hospital', async () => {
    await renderSession();
    await waitFor(() => expect(screen.getByText('signedOut')).toBeTruthy());
    let signal: AbortSignal | undefined;
    jest.spyOn(global, 'fetch').mockImplementation((_url, init) => {
      signal = init?.signal ?? undefined;
      return new Promise((_resolve, reject) => signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    });
    const answer = apiFetch('/auth/mobile/login', { auth: false }).then(
      () => 'used',
      () => 'dropped',
    );
    await act(async () => selectBranch(NARAHENPITA));
    expect(signal?.aborted).toBe(true);
    expect(await answer).toBe('dropped');
  });
});

describe('S02 assistant chat of a signed-in user', () => {
  const key = historyKey(WATTALA.id, 'u-1');
  const message = { id: 'm1', role: 'user' as const, text: 'Is my sugar test ready?', createdAt: FIXED_NOW.toISOString() };

  it('is saved encrypted and can be read again', async () => {
    await saveHistory(key, [message]);
    expect(await AsyncStorage.getItem(key)).not.toBeNull();
    expect(await plainStorage()).not.toContain('sugar');
    expect(await loadHistory(key)).toEqual([message]);
  });

  it('cannot be opened after sign-out or under another account', async () => {
    await saveHistory(key, [message]);
    const otherKey = historyKey(WATTALA.id, 'u-2');
    await AsyncStorage.setItem(otherKey, (await AsyncStorage.getItem(key)) ?? '');
    expect(await loadHistory(otherKey)).toEqual([]);
    await clearPersistedCache();
    expect(await loadHistory(key)).toEqual([]);
  });

  it('deletes old plain chats of signed-in users and keeps guest chats', async () => {
    const guest = historyKey(WATTALA.id, null);
    await AsyncStorage.setItem(key, JSON.stringify([message]));
    await AsyncStorage.setItem(guest, JSON.stringify([message]));
    expect(await loadHistory(key)).toEqual([]);
    await removePlainHistories();
    expect(await AsyncStorage.getItem(key)).toBeNull();
    expect(await loadHistory(guest)).toEqual([message]);
  });

  it('a message that arrives after sign-out is not saved', async () => {
    await destroyCacheKey();
    await saveHistory(key, [message]);
    expect(await AsyncStorage.getItem(key)).toBeNull();
    expect(await SecureStore.getItemAsync(CACHE_SECRET_NAME)).toBeNull();
  });

  it('a save still waiting at sign-out makes no new key and saves nothing', async () => {
    const saves = [saveHistory(key, [message]), saveHistory(key, [message])];
    await destroyCacheKey();
    await Promise.all(saves);
    expect(await SecureStore.getItemAsync(CACHE_SECRET_NAME)).toBeNull();
    expect(await loadHistory(key)).toEqual([]);
  });

  it('keeps the newest save when saves overlap', async () => {
    const second = { ...message, id: 'm2', text: 'second' };
    await Promise.all([saveHistory(key, [message]), saveHistory(key, [message, second])]);
    expect(await loadHistory(key)).toEqual([message, second]);
  });
});
