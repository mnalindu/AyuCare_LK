import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react-native';

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock'),
  useReducedMotion: () => false,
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

import { mockApi } from '@/api/mock';
import { sampleDirectory } from '@/config/directory.sample';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { bookDoctorFromSearch } from '@/features/search/bookFromSearch';
import { clearRecentSearches, loadRecentSearches, RECENT_SEARCHES_KEY, saveRecentSearch } from '@/features/search/recent';
import { SearchScreen } from '@/features/search/SearchScreen';
import {
  addRecentSearch,
  countResults,
  MAX_RECENT_SEARCHES,
  orderWeekdays,
  parseRecentSearches,
  searchAll,
  SEARCH_DEBOUNCE_MS,
} from '@/features/search/searchLogic';
import { useDebouncedValue } from '@/lib/hooks';
import { resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { clearPostSignInTarget, peekPostSignInTarget } from '@/session/intent';
import type { PublicDoctor } from '@/types';

import { setupMock, signInAs } from '../helpers';
import { renderWithProviders } from '../render';

const WATTALA = sampleDirectory.branches.find((b) => b.id === 'hemas-wattala')!;

const DOCTORS: PublicDoctor[] = [
  { id: 'd1', fullName: 'Sample Alpha', specialty: 'Cardiology', availableDays: [5, 1, 3] },
  { id: 'd2', fullName: 'Sample Beta', specialty: 'Dermatology' },
  { id: 'd3', fullName: 'Sample Gamma', specialty: 'Cardiology' },
];

describe('V6 search: debounce', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('only publishes the value after it stops changing for 250 ms', async () => {
    jest.useFakeTimers();
    expect(SEARCH_DEBOUNCE_MS).toBe(250);
    const { result, rerender } = await renderHook(({ value }: { value: string }) => useDebouncedValue(value, SEARCH_DEBOUNCE_MS), {
      initialProps: { value: '' },
    });
    await rerender({ value: 'c' });
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    await rerender({ value: 'ca' });
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    // 400 ms since the first key, but only 200 ms since the last: still the old value.
    expect(result.current).toBe('');
    await act(async () => {
      jest.advanceTimersByTime(49);
    });
    expect(result.current).toBe('');
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe('ca');
  });
});

describe('V6 search: grouping', () => {
  it('groups doctors, specialties, services and hospitals in a fixed order', () => {
    const groups = searchAll({ query: 'cardio', doctors: DOCTORS, directory: sampleDirectory, branch: WATTALA });
    expect(groups.map((g) => g.key)).toEqual(['doctors', 'specialties']);
    const doctors = groups[0]!;
    expect(doctors.key === 'doctors' && doctors.items.map((d) => d.id)).toEqual(['d1', 'd3']);
    const specialties = groups[1]!;
    expect(specialties.key === 'specialties' && specialties.items).toEqual([{ name: 'Cardiology', doctorCount: 2 }]);

    const mixed = searchAll({ query: 'consult', doctors: DOCTORS, directory: sampleDirectory, branch: WATTALA });
    // Services of the selected branch, and hospitals whose services match.
    expect(mixed.map((g) => g.key)).toEqual(['services', 'hospitals']);

    const hospitals = searchAll({ query: '  HEMAS ', doctors: DOCTORS, directory: sampleDirectory, branch: WATTALA });
    expect(hospitals.map((g) => g.key)).toEqual(['hospitals']);
    expect(countResults(hospitals)).toBe(2);
  });

  it('matches every word of the query, case-insensitive', () => {
    const groups = searchAll({ query: 'beta derma', doctors: DOCTORS, directory: sampleDirectory, branch: WATTALA });
    expect(groups).toHaveLength(1);
    expect(countResults(groups)).toBe(1);
  });

  it('returns nothing for a blank query, except the doctors browse list', () => {
    expect(searchAll({ query: '   ', doctors: DOCTORS, directory: sampleDirectory, branch: WATTALA })).toEqual([]);
    const browse = searchAll({ query: '', doctors: DOCTORS, directory: sampleDirectory, branch: WATTALA, filter: 'doctors' });
    expect(browse).toEqual([{ key: 'doctors', items: DOCTORS }]);
    const onlyDoctors = searchAll({ query: 'hemas', doctors: DOCTORS, directory: sampleDirectory, branch: WATTALA, filter: 'doctors' });
    expect(onlyDoctors).toEqual([]);
  });

  it('still searches the directory without a branch', () => {
    const groups = searchAll({ query: 'narahenpita', doctors: undefined, directory: sampleDirectory, branch: null });
    expect(groups.map((g) => g.key)).toEqual(['hospitals']);
  });

  it('orders weekdays Monday first', () => {
    expect(orderWeekdays([0, 5, 1, 3, 3, 9])).toEqual([1, 3, 5, 0]);
  });
});

describe('V6 search: recent searches', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('puts the latest first, de-duplicates and caps at 8', () => {
    let list: string[] = [];
    for (let i = 1; i <= 10; i += 1) list = addRecentSearch(list, `query ${i}`);
    expect(MAX_RECENT_SEARCHES).toBe(8);
    expect(list).toHaveLength(8);
    expect(list[0]).toBe('query 10');
    expect(list).not.toContain('query 2');

    list = addRecentSearch(list, '  QUERY   5 ');
    expect(list[0]).toBe('QUERY 5');
    expect(list.filter((q) => q.toLowerCase() === 'query 5')).toHaveLength(1);
    expect(list).toHaveLength(8);
    expect(addRecentSearch(list, '   ')).toEqual(list);
  });

  it('persists, survives bad data and clears', async () => {
    await saveRecentSearch('Cardiology');
    await saveRecentSearch('Wattala');
    await saveRecentSearch('cardiology');
    expect(await loadRecentSearches()).toEqual(['cardiology', 'Wattala']);
    await clearRecentSearches();
    expect(await loadRecentSearches()).toEqual([]);
    expect(await AsyncStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull();

    expect(parseRecentSearches('not json')).toEqual([]);
    expect(parseRecentSearches('{"a":1}')).toEqual([]);
    expect(parseRecentSearches(JSON.stringify(['a', 3, 'A', 'b']))).toEqual(['a', 'b']);
  });
});

describe('V6 search: book from search', () => {
  beforeEach(() => {
    clearPostSignInTarget();
    bookingDraft.reset();
  });

  it('signed out: preselects the doctor and continues to booking after sign-in', () => {
    const result = bookDoctorFromSearch(DOCTORS[0]!, { signedIn: false, role: null, hasBranch: true });
    expect(result).toEqual({ kind: 'navigate', href: '/sign-in' });
    expect(peekPostSignInTarget()).toBe('/book/date');
    expect(bookingDraft.get().doctor).toEqual({ id: 'd1', fullName: 'Sample Alpha', specialty: 'Cardiology' });
    expect(bookingDraft.get().mode).toBe('book');
  });

  it('signed-in patient goes straight to the date step with the doctor chosen', () => {
    bookingDraft.setDoctor({ id: 'd2', fullName: 'Sample Beta', specialty: 'Dermatology' });
    bookingDraft.setDate('2026-12-12');
    const result = bookDoctorFromSearch(DOCTORS[0]!, { signedIn: true, role: 'PATIENT', hasBranch: true });
    expect(result).toEqual({ kind: 'navigate', href: '/book/date' });
    expect(peekPostSignInTarget()).toBeNull();
    expect(bookingDraft.get().doctor?.id).toBe('d1');
    expect(bookingDraft.get().date).toBeNull();
  });

  it('doctors cannot book', () => {
    expect(bookDoctorFromSearch(DOCTORS[0]!, { signedIn: true, role: 'DOCTOR', hasBranch: true })).toEqual({ kind: 'patientsOnly' });
    expect(bookingDraft.get().doctor).toBeNull();
  });
});

describe('V6 search screen', () => {
  beforeEach(async () => {
    setupMock();
    resetBranchStoreForTests();
    await AsyncStorage.clear();
    clearPostSignInTarget();
    bookingDraft.reset();
    jest.mocked(router.push).mockClear();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it('without a branch: prompts to choose a hospital and still finds hospitals', async () => {
    await renderWithProviders(<SearchScreen />);
    expect(screen.getByTestId('search-choose-hospital')).toBeTruthy();
    expect(screen.getByText('Search AyuCare')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Search doctors, specialties, services and hospitals'), 'wattala');
    expect(await screen.findByTestId('search-hospital-hemas-wattala')).toBeTruthy();
    expect(screen.getByText('Hospitals')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('search-choose-hospital-button'));
    expect(router.push).toHaveBeenCalledWith('/branch-picker');
  });

  it('shows the no-results state', async () => {
    await renderWithProviders(<SearchScreen />);
    await fireEvent.changeText(screen.getByLabelText('Search doctors, specialties, services and hospitals'), 'zzzz');
    expect(await screen.findByText('No results for "zzzz"')).toBeTruthy();
  });

  it('finds a doctor, opens the profile and books after sign-in', async () => {
    await selectBranch(WATTALA);
    const [doctor] = await mockApi.public.listDoctors(WATTALA);
    await renderWithProviders(<SearchScreen />);
    await fireEvent.changeText(screen.getByLabelText('Search doctors, specialties, services and hospitals'), doctor!.fullName);
    await fireEvent.press(await screen.findByTestId(`search-doctor-${doctor!.id}`));
    expect(screen.getByTestId('doctor-profile-sheet')).toBeTruthy();
    expect(screen.getByTestId('doctor-profile-days')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('confirm-sheet-confirm'));
    expect(router.push).toHaveBeenCalledWith('/sign-in');
    expect(peekPostSignInTarget()).toBe('/book/date');
    expect(bookingDraft.get().doctor?.id).toBe(doctor!.id);
    await waitFor(async () => expect(await loadRecentSearches()).toEqual([doctor!.fullName]));
  });

  it('signed-in patient books straight to the date step; recent searches can be cleared', async () => {
    await selectBranch(WATTALA);
    await signInAs('PATIENT');
    await saveRecentSearch('Cardiology');
    const [doctor] = await mockApi.public.listDoctors(WATTALA);
    jest.mocked(useLocalSearchParams).mockReturnValue({ filter: 'doctors' });
    await renderWithProviders(<SearchScreen />);
    expect(await screen.findByTestId('recent-searches')).toBeTruthy();
    await fireEvent.press(await screen.findByTestId(`search-doctor-${doctor!.id}`));
    await waitFor(() => expect(screen.getByTestId('doctor-profile-sheet')).toBeTruthy());
    // Session restored: no "sign in first" note.
    await waitFor(() => expect(screen.queryByText('You will sign in first, then continue booking with this doctor.')).toBeNull());
    await fireEvent.press(screen.getByTestId('confirm-sheet-confirm'));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/book/date'));
    expect(peekPostSignInTarget()).toBeNull();

    await fireEvent.press(screen.getByLabelText('Clear recent searches'));
    await waitFor(() => expect(screen.queryByTestId('recent-searches')).toBeNull());
  });
});
