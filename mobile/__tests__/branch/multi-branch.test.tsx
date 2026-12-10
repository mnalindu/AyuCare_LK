import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { Pressable, Text } from 'react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: () => null,
}));

import { router } from 'expo-router';

import { activeDevOverride, assertSecureUrl, resolveBaseUrl } from '@/api/client';
import { searchBranches } from '@/api/directory';
import { ApiError } from '@/api/errors';
import { mockApi } from '@/api/mock';
import { DEFAULT_SEED, getDb, hashSeed } from '@/api/mock/db';
import { queryKeys } from '@/api/queryKeys';
import BranchPickerScreen from '@/app/branch-picker';
import { sampleDirectory } from '@/config/directory.sample';
import { useProfile } from '@/features/patient/hooks';
import { CACHE_KEY } from '@/lib/queryClient';
import { clearBranch, getSelectedBranch, NO_BRANCH_ID, resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { useSession } from '@/session/session';
import { sanitizeKeyPart, sessionKeys, tokenStore } from '@/session/tokenStore';
import type { Branch } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { makeQueryClient, renderWithProviders } from '../render';

const WATTALA = sampleDirectory.branches.find((b) => b.id === 'hemas-wattala') as Branch;
const NARAHENPITA = sampleDirectory.branches.find((b) => b.id === 'asiri-narahenpita') as Branch;

beforeEach(async () => {
  setupMock();
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  await clearBranch();
  await tokenStore.clear();
  for (const b of sampleDirectory.branches) await tokenStore.clear(b.id);
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.back).mockClear();
});

describe('V5 API base URL', () => {
  it('uses the selected branch apiBaseUrl', () => {
    expect(resolveBaseUrl({ isDev: false, devOverride: '', branch: WATTALA })).toBe('https://wattala.hemas.example.invalid/api/v1');
  });

  it('lets EXPO_PUBLIC_API_URL override the branch only in development', () => {
    const env = { devOverride: 'http://10.0.2.2:3000/api/v1/', branch: WATTALA };
    expect(resolveBaseUrl({ ...env, isDev: true })).toBe('http://10.0.2.2:3000/api/v1');
    expect(activeDevOverride({ isDev: true, devOverride: env.devOverride })).toBe('http://10.0.2.2:3000/api/v1');
    expect(resolveBaseUrl({ ...env, isDev: false })).toBe('https://wattala.hemas.example.invalid/api/v1');
    expect(activeDevOverride({ isDev: false, devOverride: env.devOverride })).toBe('');
  });

  it('throws a typed error when no branch is selected', () => {
    let error: unknown;
    try {
      resolveBaseUrl({ isDev: false, devOverride: '', branch: null });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe('NO_BRANCH');
  });

  it('rejects non-https URLs outside development', () => {
    const insecure: Branch = { ...WATTALA, apiBaseUrl: 'http://wattala.example.invalid/api/v1' };
    expect(() => resolveBaseUrl({ isDev: false, devOverride: '', branch: insecure })).toThrow(ApiError);
    expect(() => assertSecureUrl('http://x.invalid', false)).toThrow(/https/);
    expect(resolveBaseUrl({ isDev: true, devOverride: '', branch: insecure })).toBe('http://wattala.example.invalid/api/v1');
  });
});

describe('V5 sessions and query keys per branch', () => {
  it('namespaces SecureStore keys per branch with safe characters', async () => {
    expect(sanitizeKeyPart('a/b c:d')).toBe('a_b_c_d');
    expect(sessionKeys('hemas-wattala').access).toBe('session.hemas-wattala.accessToken');
    await selectBranch(WATTALA);
    await tokenStore.save({ accessToken: 'tok-w', refreshToken: 'r-w' }, { id: 'u1', role: 'PATIENT', fullName: 'Test' });
    expect(jest.mocked(SecureStore.setItemAsync)).toHaveBeenCalledWith('session.hemas-wattala.accessToken', 'tok-w');
    // Another branch never sees this branch's token.
    await selectBranch(NARAHENPITA);
    expect(tokenStore.getAccessToken()).toBeNull();
    await selectBranch(WATTALA);
    expect((await tokenStore.load()).tokens?.accessToken).toBe('tok-w');
  });

  it('every patient and doctor query key includes the branch id', () => {
    const b = 'branch-x';
    const keys = [
      queryKeys.public.doctors(b),
      queryKeys.patient.profile(b),
      queryKeys.patient.appointments(b),
      queryKeys.patient.appointmentList(b, 'upcoming'),
      queryKeys.patient.appointment(b, 'a1'),
      queryKeys.patient.doctors(b),
      queryKeys.patient.availability(b, 'd', '2026-12-10', '2026-12-11'),
      queryKeys.patient.slots(b, 'd', '2026-12-10'),
      queryKeys.patient.queue(b),
      queryKeys.doctor.profile(b),
      queryKeys.doctor.appointments(b),
      queryKeys.doctor.appointmentList(b, 'f', 't', ''),
      queryKeys.doctor.appointment(b, 'a1'),
      queryKeys.doctor.patientSummary(b, 'p1'),
      queryKeys.doctor.queue(b),
      queryKeys.doctor.schedule(b, 'f', 't'),
    ];
    for (const key of keys) expect(key[1]).toBe(b);
  });

  it('hooks key their data by the selected branch', async () => {
    await selectBranch(WATTALA);
    await signInAs('PATIENT');
    const client = makeQueryClient();
    const { QueryClientProvider } = jest.requireActual<typeof import('@tanstack/react-query')>('@tanstack/react-query');
    const { result } = await renderHook(() => useProfile(), {
      wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(client.getQueryData(['patient', 'hemas-wattala', 'profile'])).toBeDefined();
  });
});

function SwitchProbe({ onReady }: { onReady: (s: ReturnType<typeof useSession>) => void }) {
  const session = useSession();
  onReady(session);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="noop" onPress={() => undefined}>
      <Text>{session.status}</Text>
    </Pressable>
  );
}

describe('V5 branch switch', () => {
  it('signs out, clears the query and persisted caches, then selects the new branch', async () => {
    await selectBranch(WATTALA);
    const client = makeQueryClient();
    let s: ReturnType<typeof useSession> | null = null;
    await renderWithProviders(<SwitchProbe onReady={(x) => (s = x)} />, client);
    await waitFor(() => expect(screen.getByText('signedOut')).toBeTruthy());
    await act(async () => {
      await s?.signInDemo('PATIENT');
    });
    expect(screen.getByText('signedIn')).toBeTruthy();
    client.setQueryData(queryKeys.patient.profile(WATTALA.id), { secret: true });
    await AsyncStorage.setItem(CACHE_KEY, '{"cached":true}');
    await act(async () => {
      await s?.switchBranch(NARAHENPITA);
    });
    expect(screen.getByText('signedOut')).toBeTruthy();
    expect(getSelectedBranch()?.id).toBe('asiri-narahenpita');
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(client.getQueryData(queryKeys.patient.profile(WATTALA.id))).toBeUndefined();
    expect(await AsyncStorage.getItem(CACHE_KEY)).toBeNull();
    expect(await SecureStore.getItemAsync(sessionKeys(WATTALA.id).access)).toBeNull();
  });

  it('picker asks to confirm before switching while signed in, then opens sign-in', async () => {
    await selectBranch(WATTALA);
    await signInAs('PATIENT');
    await renderWithProviders(<BranchPickerScreen />);
    await fireEvent.press(await screen.findByTestId('change-chain'));
    await fireEvent.press(await screen.findByTestId('chain-asiri'));
    await fireEvent.press(await screen.findByTestId('branch-asiri-narahenpita'));
    expect(await screen.findByText('You will be signed out of Wattala. You can sign in to Narahenpita next.')).toBeTruthy();
    expect(getSelectedBranch()?.id).toBe('hemas-wattala');
    await fireEvent.press(screen.getByTestId('confirm-sheet-confirm'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/sign-in'));
    expect(getSelectedBranch()?.id).toBe('asiri-narahenpita');
    expect(tokenStore.getAccessToken()).toBeNull();
  });

  it('picker remembers the last choice and opens at its chain', async () => {
    await selectBranch(NARAHENPITA);
    resetBranchStoreForTests();
    await renderWithProviders(<BranchPickerScreen />);
    const row = await screen.findByTestId('branch-asiri-narahenpita');
    expect(row.props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByText('Last chosen')).toBeTruthy();
  });

  it('picker search filters branches by name or city', async () => {
    expect(searchBranches(sampleDirectory, 'watt').map((b) => b.id)).toEqual(['hemas-wattala']);
    expect(searchBranches(sampleDirectory, 'asiri').map((b) => b.id)).toEqual(['asiri-narahenpita']);
    await renderWithProviders(<BranchPickerScreen />);
    await screen.findByTestId('chain-hemas');
    await fireEvent.changeText(screen.getByTestId('branch-search'), 'narahen');
    expect(await screen.findByTestId('branch-asiri-narahenpita')).toBeTruthy();
    expect(screen.queryByTestId('chain-hemas')).toBeNull();
  });
});

describe('V5 per-branch mock data', () => {
  it('keeps the default seed without a branch and differs per branch', async () => {
    expect(getSelectedBranch()).toBeNull();
    expect(getDb(NO_BRANCH_ID).doctors[0]?.fullName).toBe('Anjali Perera');
    expect(hashSeed('hemas-wattala')).not.toBe(hashSeed('asiri-narahenpita'));
    expect(hashSeed('hemas-wattala')).not.toBe(DEFAULT_SEED);
    const a = getDb('hemas-wattala');
    const b = getDb('asiri-narahenpita');
    expect(a.doctors.map((d) => d.fullName)).not.toEqual(b.doctors.map((d) => d.fullName));
    expect(a.appointments.map((x) => `${x.doctorId}${x.date}${x.time}`)).not.toEqual(
      b.appointments.map((x) => `${x.doctorId}${x.date}${x.time}`),
    );
    // Same ids so demo flows work everywhere.
    expect(a.doctors[0]?.id).toBe('doc-1');
    const pa = await mockApi.public.listDoctors(WATTALA);
    const pb = await mockApi.public.listDoctors(NARAHENPITA);
    expect(pa.map((d) => d.fullName)).not.toEqual(pb.map((d) => d.fullName));
  });

  it('demo sign-in works per branch and a token from one branch is rejected by another', async () => {
    await selectBranch(WATTALA);
    await signInAs('DOCTOR');
    const profile = await mockApi.doctor.getProfile();
    expect(profile.fullName).toBe(getDb('hemas-wattala').doctors[0]?.fullName);
    const token = tokenStore.getAccessToken() ?? '';
    await selectBranch(NARAHENPITA);
    await tokenStore.save({ accessToken: token, refreshToken: null }, { id: 'u-doc-1', role: 'DOCTOR', fullName: 'x' });
    await expect(mockApi.doctor.getProfile()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});
