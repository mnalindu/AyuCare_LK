import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

const mockMotion = { reduce: false };

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock'),
  useReducedMotion: () => mockMotion.reduce,
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return <Text>{`redirect:${href}`}</Text>;
  },
}));

import { router, useLocalSearchParams } from 'expo-router';
import { useSharedValue } from 'react-native-reanimated';

import BranchPickerScreen from '@/app/branch-picker';
import { sampleDirectory } from '@/config/directory.sample';
import { heroImages } from '@/config/media';
import { HeroCarousel } from '@/features/landing/HeroCarousel';
import { LandingScreen } from '@/features/landing/LandingScreen';
import { heroMessages } from '@/i18n';
import { BRANCH_STORAGE_KEY, getSelectedBranch, loadBranch, resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { peekPostSignInTarget, clearPostSignInTarget } from '@/session/intent';

import { setupMock } from '../helpers';
import { renderWithProviders } from '../render';

const WATTALA = sampleDirectory.branches.find((b) => b.id === 'hemas-wattala')!;

beforeEach(async () => {
  setupMock();
  mockMotion.reduce = false;
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  clearPostSignInTarget();
  jest.mocked(router.push).mockClear();
  jest.mocked(router.back).mockClear();
  jest.mocked(router.replace).mockClear();
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

describe('V4 landing page', () => {
  it('renders the hero message and every section with the sample directory', async () => {
    await renderWithProviders(<LandingScreen />);
    expect(screen.getByText(heroMessages[0]!.title)).toBeTruthy();
    expect(await screen.findByText('Hemas Hospitals')).toBeTruthy();
    expect(screen.getByText('Asiri Health')).toBeTruthy();
    expect(screen.getAllByText('Sample').length).toBeGreaterThan(0);
    for (const title of ['Choose your hospital', 'Our services', 'Three simple steps', 'Your visit, simplified', 'About AyuCare', 'Frequently asked questions']) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    expect(screen.getByText('Coming soon')).toBeTruthy();
    expect(screen.getByText('Contact')).toBeTruthy();
  });

  it('shows the Find-a-doctor prompt when no branch is selected', async () => {
    await renderWithProviders(<LandingScreen />);
    await screen.findByText('Hemas Hospitals');
    expect(screen.getByTestId('doctors-prompt')).toBeTruthy();
    expect(screen.getByText('Choose a hospital to see its doctors')).toBeTruthy();
  });

  it('lists public doctors once a branch is selected and saves the choice', async () => {
    await renderWithProviders(<LandingScreen />);
    await fireEvent.press(await screen.findByTestId('chain-hemas'));
    await fireEvent.press(screen.getByTestId('branch-hemas-wattala'));
    await waitFor(() => expect(getSelectedBranch()?.id).toBe('hemas-wattala'));
    expect(await screen.findByTestId('public-doctor-doc-1')).toBeTruthy();
    expect(screen.queryByTestId('doctors-prompt')).toBeNull();
    expect(JSON.parse((await AsyncStorage.getItem(BRANCH_STORAGE_KEY)) ?? '{}').id).toBe('hemas-wattala');
  });

  it('Book an appointment while signed out asks for a hospital, then signs in, then books', async () => {
    await renderWithProviders(<LandingScreen />);
    await fireEvent.press(screen.getByTestId('cta-book'));
    expect(peekPostSignInTarget()).toBe('/book');
    expect(router.push).toHaveBeenCalledWith({ pathname: '/branch-picker', params: { next: 'sign-in' } });
  });

  it('Find a doctor goes to search', async () => {
    await renderWithProviders(<LandingScreen />);
    await fireEvent.press(screen.getByTestId('cta-find-doctor'));
    expect(router.push).toHaveBeenCalledWith('/search');
  });
});

function CarouselHarness() {
  const scrollY = useSharedValue(0);
  return <HeroCarousel images={heroImages} height={500} scrollY={scrollY} topInset={0} onBook={jest.fn()} onFindDoctor={jest.fn()} />;
}

describe('V4 hero carousel', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('advances on the 5 s timer', async () => {
    jest.useFakeTimers();
    await renderWithProviders(<CarouselHarness />);
    expect(screen.getByText(heroMessages[0]!.title)).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.getByText(heroMessages[1]!.title)).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.getByText(heroMessages[2]!.title)).toBeTruthy();
  });

  it('does not auto-advance when reduced motion is on', async () => {
    mockMotion.reduce = true;
    jest.useFakeTimers();
    await renderWithProviders(<CarouselHarness />);
    await act(async () => {
      jest.advanceTimersByTime(15000);
    });
    expect(screen.getByText(heroMessages[0]!.title)).toBeTruthy();
    expect(screen.queryByText(heroMessages[1]!.title)).toBeNull();
  });
});

describe('V5 basics: branch store and picker', () => {
  it('selectBranch persists and is restored on the next start', async () => {
    await selectBranch(WATTALA);
    expect(await AsyncStorage.getItem(BRANCH_STORAGE_KEY)).toContain('hemas-wattala');
    resetBranchStoreForTests();
    expect(getSelectedBranch()).toBeNull();
    expect((await loadBranch())?.id).toBe('hemas-wattala');
  });

  it('picker: chain then branch, saves and goes to sign-in when asked', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ next: 'sign-in' });
    await renderWithProviders(<BranchPickerScreen />);
    await fireEvent.press(await screen.findByTestId('chain-asiri'));
    await fireEvent.press(await screen.findByTestId('branch-asiri-narahenpita'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/sign-in'));
    expect(JSON.parse((await AsyncStorage.getItem(BRANCH_STORAGE_KEY)) ?? '{}').id).toBe('asiri-narahenpita');
  });
});
