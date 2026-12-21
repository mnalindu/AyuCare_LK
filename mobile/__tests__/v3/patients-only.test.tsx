import * as fs from 'fs';
import * as path from 'path';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { Text } from 'react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: ({ href }: { href: string }) => {
    const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
    return <MockText>{`redirect:${href}`}</MockText>;
  },
}));

import { mockApi, mockConfig } from '@/api/mock';
import { DEMO_EMAILS, getDb } from '@/api/mock/db';
import SignInScreen from '@/app/(auth)/sign-in';
import Index from '@/app/index';
import { sampleDirectory } from '@/config/directory.sample';
import { LocalBrain } from '@/features/assistant/brain';
import { FALLBACK_TOPICS } from '@/features/assistant/brain/match';
import { APP_ROUTES, KNOWLEDGE_AUDIENCES, knowledgeBase } from '@/features/assistant/knowledge';
import { historyKey } from '@/features/assistant/persistence';
import { audienceFor } from '@/features/assistant/store';
import { assistantStrings } from '@/features/assistant/strings';
import type { AssistantAudience } from '@/features/assistant/types';
import { heroMessages } from '@/i18n';
import { CACHE_KEY } from '@/lib/queryClient';
import { resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { homeFor } from '@/session/guards';
import { useSession } from '@/session/session';
import { sessionKeys, tokenStore } from '@/session/tokenStore';
import type { Branch } from '@/types';

import { FIXED_NOW, setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const WATTALA = sampleDirectory.branches.find((b) => b.id === 'hemas-wattala') as Branch;
const PORTAL_MESSAGE = 'Use the AyuCare staff web portal.';

function SessionStatusProbe() {
  const { status, user } = useSession();
  return <Text testID="session">{`${status}:${user?.role ?? 'none'}`}</Text>;
}

async function openSignIn(): Promise<void> {
  await renderWithProviders(
    <>
      <SignInScreen />
      <SessionStatusProbe />
    </>,
  );
  await screen.findByTestId('sign-in-submit');
  await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent('signedOut:none'));
}

async function submit(email: string): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), 'any-password-1');
  await fireEvent.press(screen.getByTestId('sign-in-submit'));
}

async function expectNothingStored(): Promise<void> {
  expect(screen.getByTestId('session')).toHaveTextContent('signedOut:none');
  expect(tokenStore.getAccessToken()).toBeNull();
  const keys = sessionKeys(WATTALA.id);
  for (const key of Object.values(keys)) expect(await SecureStore.getItemAsync(key)).toBeNull();
}

beforeEach(async () => {
  setupMock();
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  await selectBranch(WATTALA);
  await tokenStore.clear();
});

afterEach(() => jest.restoreAllMocks());

describe('sign-in is for patients only', () => {
  it('shows no Patient/Doctor switch and no demo doctor button', async () => {
    await openSignIn();
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(screen.queryByTestId('demo-doctor')).toBeNull();
    expect(screen.queryByText(/doctor/i)).toBeNull();
    expect(screen.getByRole('button', { name: 'Create patient account' })).toBeTruthy();
    expect(screen.getByTestId('demo-patient')).toBeTruthy();
  });

  it('lets a patient sign in with email and password', async () => {
    await openSignIn();
    await submit(DEMO_EMAILS.patient);
    await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent('signedIn:PATIENT'));
  });

  it('lets a patient sign in with the demo button', async () => {
    await openSignIn();
    await fireEvent.press(screen.getByTestId('demo-patient'));
    await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent('signedIn:PATIENT'));
  });

  it.each(['DOCTOR', 'RECEPTIONIST', 'PHARMACIST', 'CASHIER', 'ADMIN'])(
    'refuses a %s account with the staff portal message and stores nothing',
    async (role) => {
      getDb(WATTALA.id).users.push({ id: 'u-test-staff', role, fullName: 'Test Staff', email: 'staff.test@example.com', password: null });
      await openSignIn();
      const write = jest.mocked(SecureStore.setItemAsync);
      write.mockClear();
      await submit('staff.test@example.com');
      expect(await screen.findByText(PORTAL_MESSAGE)).toBeTruthy();
      expect(write).not.toHaveBeenCalled();
      await expectNothingStored();
    },
  );

  it('refuses and cleans up when only the server profile says the account is a doctor', async () => {
    jest.spyOn(mockApi.auth, 'me').mockResolvedValue({ id: 'u-pat-1', role: 'DOCTOR', fullName: 'Test' });
    await openSignIn();
    await submit(DEMO_EMAILS.patient);
    expect(await screen.findByText(PORTAL_MESSAGE)).toBeTruthy();
    await expectNothingStored();
  });
});

describe('a doctor session from an older app version', () => {
  it('is cleared at start and the landing page opens', async () => {
    await tokenStore.save(
      { accessToken: 'old-access', refreshToken: 'old-refresh' },
      { id: 'u-doc-1', role: 'DOCTOR', fullName: 'Old Doctor' },
    );
    await AsyncStorage.setItem(CACHE_KEY, '{"old":"doctor data"}');
    const oldChat = historyKey(WATTALA.id, 'u-doc-1');
    await AsyncStorage.setItem(oldChat, '[{"text":"Next patient: Test P."}]');
    await renderWithProviders(
      <>
        <Index />
        <SessionStatusProbe />
      </>,
    );
    expect(await screen.findByTestId('landing-screen')).toBeTruthy();
    expect(screen.queryByText(/^redirect:/)).toBeNull();
    expect(await AsyncStorage.getItem(CACHE_KEY)).toBeNull();
    expect(await AsyncStorage.getItem(oldChat)).toBeNull();
    await expectNothingStored();
  });

  it('never gets a home screen of its own', () => {
    expect(homeFor('PATIENT')).toBe('/home');
    expect(homeFor('DOCTOR')).toBe('/sign-in');
    expect(homeFor(undefined)).toBe('/sign-in');
  });
});

describe('routes', () => {
  it('has no route under /doctor; the patient page of a doctor is /doctors/[id]', () => {
    const appDir = path.join(__dirname, '..', '..', 'src', 'app');
    const files = fs.readdirSync(appDir, { recursive: true }).map((f) => String(f).split(path.sep));
    expect(files.filter((parts) => parts.some((p) => p === '(doctor)' || p === 'doctor'))).toEqual([]);
    expect(APP_ROUTES.filter((r: string) => r === '/doctor' || r.startsWith('/doctor/'))).toEqual([]);
    expect(APP_ROUTES.filter((r) => r.startsWith('/doctors'))).toEqual(['/doctors/[id]']);
  });
});

describe('assistant', () => {
  const audiences: AssistantAudience[] = ['signedOut', 'patient'];

  it('has only the signedOut and patient audiences', () => {
    expect(Object.keys(assistantStrings.starterChips).sort()).toEqual(['patient', 'signedOut']);
    expect(Object.keys(FALLBACK_TOPICS).sort()).toEqual(['patient', 'signedOut']);
    expect([...KNOWLEDGE_AUDIENCES].sort()).toEqual(['everyone', 'patient', 'signedOut']);
    expect(audienceFor('signedIn', 'DOCTOR')).toBe('signedOut');
    expect(knowledgeBase.filter((e) => e.id.startsWith('doctor-'))).toEqual([]);
  });

  it.each([
    'how do I call the next patient',
    'who is next',
    "today's summary",
    'how many patients are waiting',
    'my schedule',
    'where is my doctor profile',
    'doctor login',
    'list doctors',
    'find a doctor',
  ])('never offers a doctor screen for "%s"', async (question) => {
    const live = {
      queryClient: new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } }),
      api: mockApi,
      user: null,
      branch: WATTALA,
      online: true,
      now: () => FIXED_NOW,
    };
    for (const audience of audiences) {
      const r = await new LocalBrain().reply(question, { audience, assistantName: 'Ayu', branchId: WATTALA.id, history: [], live });
      expect((r.actions ?? []).filter((a) => a.route.startsWith('/doctor'))).toEqual([]);
      expect(r.chips ?? []).not.toEqual(expect.arrayContaining(['Call next patient']));
    }
  });

  it('sends doctors to the staff web portal and does not mention a switch that is gone', async () => {
    const r = await new LocalBrain().reply('How do I log in as a doctor?', {
      audience: 'signedOut',
      assistantName: 'Ayu',
      branchId: null,
      history: [],
    });
    expect(r.intent.id).toBe('sign-in');
    expect(r.text).toContain('staff web portal');
    const answers = knowledgeBase.map((e) => e.answer).join('\n');
    expect(answers).not.toContain('"Doctor" at the top');
    expect(answers).not.toContain('Doctors can see today');
  });
});

describe('demo live queue', () => {
  it('still moves forward by itself until the patient is called and seen', async () => {
    await signInAs('PATIENT');
    mockConfig.autoAdvanceMs = 20_000;
    const seen: string[] = [];
    let ahead = Number.POSITIVE_INFINITY;
    for (let step = 0; step <= 12; step += 1) {
      const at = new Date(FIXED_NOW.getTime() + step * 20_000);
      mockConfig.now = () => at;
      const q = await mockApi.queue.getMyQueue();
      if (!q) throw new Error('the demo patient has a queue entry today');
      expect(q.patientsAhead).toBeLessThanOrEqual(ahead);
      ahead = q.patientsAhead;
      if (seen[seen.length - 1] !== q.status) seen.push(q.status);
    }
    expect(seen).toEqual(['WAITING', 'CALLED', 'IN_CONSULTATION', 'COMPLETED']);
    const past = await mockApi.patient.listAppointments('past');
    expect(past.some((a) => a.date === '2026-12-10' && a.status === 'COMPLETED')).toBe(true);
  });
});

describe('landing hero', () => {
  it('no longer advertises a doctor app', () => {
    expect(heroMessages[5]).toEqual({
      eyebrow: 'Doctors',
      title: 'See when your doctor is available',
      subtitle: 'Check the days and free times before you book.',
    });
  });
});
