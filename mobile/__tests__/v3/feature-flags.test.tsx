import * as fs from 'fs';
import * as path from 'path';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { onlineManager, QueryClient } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { ComponentType } from 'react';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: () => null,
}));

import { router } from 'expo-router';

import { mockApi } from '@/api/mock';
import HealthScreen from '@/app/(patient)/(tabs)/health';
import PatientHome from '@/app/(patient)/(tabs)/home';
import BillsScreen from '@/app/(patient)/bills';
import LabsScreen from '@/app/(patient)/labs';
import PharmacyScreen from '@/app/(patient)/pharmacy';
import { sampleDirectory } from '@/config/directory.sample';
import { LocalBrain } from '@/features/assistant/brain';
import { matchKnowledge } from '@/features/assistant/brain/match';
import { knowledgeBase, type KnowledgeEntry } from '@/features/assistant/knowledge';
import type { BrainResult } from '@/features/assistant/types';
import { resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { tokenStore } from '@/session/tokenStore';
import type { Branch, BranchFeature, BranchInfo } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const BRANCH = sampleDirectory.branches.find((b) => b.id === 'hemas-thalawathugoda') as Branch;

type Area = {
  feature: BranchFeature;
  tile: string;
  row: string | null;
  Screen: ComponentType;
  page: string;
  question: string;
  entry: string;
};
const AREAS: Area[] = [
  {
    feature: 'labs',
    tile: 'hospital-tile-labs',
    row: 'health-row-labs',
    Screen: LabsScreen,
    page: 'labs-screen',
    question: 'where are my lab reports',
    entry: 'lab-reports',
  },
  {
    feature: 'pharmacy',
    tile: 'hospital-tile-pharmacy',
    row: null,
    Screen: PharmacyScreen,
    page: 'pharmacy-screen',
    question: 'can I order medicines in the app',
    entry: 'pharmacy',
  },
  {
    feature: 'bills',
    tile: 'hospital-tile-bills',
    row: null,
    Screen: BillsScreen,
    page: 'bills-screen',
    question: 'how do I pay my bill',
    entry: 'billing',
  },
];

let info: BranchInfo;

function setFeatures(over: Partial<BranchInfo['features']>): void {
  jest.spyOn(mockApi.hospital, 'getBranchInfo').mockResolvedValue({ ...info, features: { ...info.features, ...over } });
}

beforeEach(async () => {
  setupMock();
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  await tokenStore.clear();
  await selectBranch(BRANCH);
  await signInAs('PATIENT');
  info = await mockApi.hospital.getBranchInfo(BRANCH);
});

afterEach(() => {
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
});

describe.each(AREAS)('$feature', ({ feature, tile, row, Screen, page }) => {
  it('on: the tile is on Home and the page opens', async () => {
    setFeatures({ [feature]: true });
    const home = await renderWithProviders(<PatientHome />);
    expect(await screen.findByTestId(tile)).toBeTruthy();
    await home.unmount();
    await renderWithProviders(<Screen />);
    expect(await screen.findByTestId(page)).toBeTruthy();
    expect(screen.queryByTestId('feature-off')).toBeNull();
  });

  it('off: no tile and no row, and the page only says that this hospital does not offer it', async () => {
    setFeatures({ [feature]: false });
    const home = await renderWithProviders(<PatientHome />);
    expect(await screen.findByTestId('hospital-tile-visits')).toBeTruthy();
    expect(screen.queryByTestId(tile)).toBeNull();
    await home.unmount();
    if (row) {
      const health = await renderWithProviders(<HealthScreen />);
      expect(await screen.findByTestId('health-row-visits')).toBeTruthy();
      await waitFor(() => expect(mockApi.hospital.getBranchInfo).toHaveBeenCalled());
      expect(screen.queryByTestId(row)).toBeNull();
      await health.unmount();
    }
    await renderWithProviders(<Screen />);
    expect(await screen.findByTestId('feature-off')).toBeTruthy();
    expect(screen.queryByTestId(page)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(router.back).toHaveBeenCalled();
  });
});

describe('a page before the answer about the hospital has come', () => {
  it('shows neither the page nor "not offered"', async () => {
    jest.spyOn(mockApi.hospital, 'getBranchInfo').mockReturnValue(new Promise(() => undefined));
    await renderWithProviders(<LabsScreen />);
    expect(screen.getAllByLabelText('Loading').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('labs-screen')).toBeNull();
    expect(screen.queryByTestId('feature-off')).toBeNull();
  });

  it('shows an error with Retry when the hospital does not answer', async () => {
    const ask = jest.spyOn(mockApi.hospital, 'getBranchInfo').mockRejectedValueOnce(new Error('down'));
    await renderWithProviders(<LabsScreen />);
    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(screen.queryByTestId('labs-screen')).toBeNull();
    ask.mockResolvedValue(info);
    await fireEvent.press(retry);
    expect(await screen.findByTestId('labs-screen')).toBeTruthy();
  });
});

describe('Home when the hospital cannot be asked', () => {
  it('says so and loads the tiles with Retry', async () => {
    const ask = jest.spyOn(mockApi.hospital, 'getBranchInfo').mockRejectedValueOnce(new Error('down'));
    await renderWithProviders(<PatientHome />);
    const retry = await screen.findByTestId('hospital-tiles-retry');
    expect(screen.getByTestId('hospital-tile-visits')).toBeTruthy();
    ask.mockResolvedValue(info);
    await fireEvent.press(retry);
    expect(await screen.findByTestId('hospital-tile-labs')).toBeTruthy();
    expect(screen.queryByTestId('hospital-tiles-retry')).toBeNull();
  });

  it('asks again on pull to refresh', async () => {
    const ask = jest.spyOn(mockApi.hospital, 'getBranchInfo').mockRejectedValueOnce(new Error('down'));
    await renderWithProviders(<PatientHome />);
    await screen.findByTestId('hospital-tiles-retry');
    ask.mockResolvedValue(info);
    const [page] = screen.root?.queryAll((n) => Boolean(n.props.refreshControl)) ?? [];
    const control = page?.props.refreshControl as { props: { onRefresh: () => void } } | undefined;
    if (!control) throw new Error('no pull to refresh');
    await act(async () => control.props.onRefresh());
    expect(await screen.findByTestId('hospital-tile-labs')).toBeTruthy();
  });
});

describe('offline with nothing saved', () => {
  it('a page says so and does not load forever', async () => {
    onlineManager.setOnline(false);
    await renderWithProviders(<LabsScreen />);
    expect(await screen.findByText('Nothing saved on this phone')).toBeTruthy();
    expect(screen.queryByLabelText('Loading')).toBeNull();
    expect(screen.queryByTestId('labs-screen')).toBeNull();
  });
});

describe('every page of a feature that can be off', () => {
  const APP_DIR = path.join(__dirname, '..', '..', 'src', 'app', '(patient)');
  it.each(['labs', 'pharmacy', 'bills', 'family'])('/%s/** is behind its gate', (folder) => {
    const dir = path.join(APP_DIR, folder);
    if (!fs.existsSync(dir)) return expect(folder).toBe('family'); // built in F12
    for (const file of fs
      .readdirSync(dir, { recursive: true })
      .map(String)
      .filter((f) => f.endsWith('.tsx'))) {
      const source = fs.readFileSync(path.join(dir, file), 'utf8');
      expect({ file, gated: source.includes(`<FeatureGate feature="${folder}"`) }).toEqual({ file, gated: true });
    }
  });
});

describe('Ayu', () => {
  const ANSWER = 'ANSWER ABOUT THE FEATURE';
  /** The same topics with an answer that can be recognised and a button to the page. */
  const entries: KnowledgeEntry[] = knowledgeBase.map((e) =>
    e.feature ? { ...e, answer: ANSWER, actions: [{ label: 'Open', route: `/${e.feature}` }] } : e,
  );
  const brain = new LocalBrain(entries);
  const ask = (question: string, online = true, audience: 'patient' | 'signedOut' = 'patient'): Promise<BrainResult> =>
    brain.reply(question, {
      audience,
      assistantName: 'Ayu',
      branchId: BRANCH.id,
      history: [],
      live: {
        queryClient: new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } }),
        api: mockApi,
        user: null,
        branch: BRANCH,
        online,
      },
    });

  it.each(AREAS)('$feature: answers when it is on', async ({ feature, question, entry }) => {
    setFeatures({ [feature]: true });
    const r = await ask(question);
    expect(r.intent.id).toBe(entry);
    expect(r.text).toBe(ANSWER);
  });

  it.each(AREAS)(
    '$feature: says it is not offered when it is off, without a button or the topic as a chip',
    async ({ feature, question, entry }) => {
      setFeatures({ [feature]: false });
      const r = await ask(question);
      expect(r.text).not.toContain(ANSWER);
      expect(r.text).toContain(BRANCH.name);
      expect(r.actions ?? []).toEqual([]);
      expect(r.intent.type).not.toBe('knowledge');
      const title = knowledgeBase.find((e) => e.id === entry)?.title ?? '';
      const related = await ask('can I see my health records');
      for (const reply of [r, related]) expect(reply.chips ?? []).not.toContain(title);
    },
  );

  it('safety still comes first when a feature is off', async () => {
    setFeatures({ pharmacy: false });
    expect((await ask('I have chest pain and need medicine')).kind).toBe('safety');
  });

  it('before sign-in the hospital is not asked: the fixed answer comes at once, as before', async () => {
    const askHospital = jest.spyOn(mockApi.hospital, 'getBranchInfo').mockReturnValue(new Promise(() => undefined));
    const question = 'how do I pay my bill';
    const before = matchKnowledge(question, 'signedOut', entries);
    expect(await ask(question, true, 'signedOut')).toEqual(before);
    expect(askHospital).not.toHaveBeenCalled();
  });

  it('answers as before when the hospital cannot be asked', async () => {
    jest.spyOn(mockApi.hospital, 'getBranchInfo').mockRejectedValue(new Error('down'));
    expect((await ask('where are my lab reports')).intent.id).toBe('lab-reports');
    expect((await ask('where are my lab reports', false)).intent.id).toBe('lab-reports');
  });
});
