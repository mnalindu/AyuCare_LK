import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: () => true,
  Redirect: () => null,
}));

// Reduce motion on for this file: animated numbers must render their final values at once.
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock'),
  useReducedMotion: () => true,
}));

import { CountUpText } from '@/components';
import { TodaySummary } from '@/features/doctor/TodaySummary';
import { dayPart, greeting } from '@/features/patient/greeting';
import { AboutSection, SettingsSection } from '@/features/shared/ProfileSections';
import { useTheme } from '@/theme';

import { setupMock } from '../helpers';
import { renderWithProviders } from '../render';

function ModeProbe() {
  const { mode, scheme } = useTheme();
  return <Text testID="mode-probe">{`${mode}:${scheme}`}</Text>;
}

describe('V7 greeting', () => {
  it('greets by the hour in Asia/Colombo, not the device time zone', () => {
    // 01:30 UTC = 07:00 Colombo.
    expect(greeting('Nimal', new Date('2026-12-10T01:30:00Z'))).toBe('Good morning, Nimal');
    // 06:30 UTC = 12:00 Colombo.
    expect(greeting('Nimal', new Date('2026-12-10T06:30:00Z'))).toBe('Good afternoon, Nimal');
    // 11:29 UTC = 16:59 Colombo; 11:30 UTC = 17:00 Colombo.
    expect(dayPart(new Date('2026-12-10T11:29:00Z'))).toBe('afternoon');
    expect(greeting('Nimal', new Date('2026-12-10T11:30:00Z'))).toBe('Good evening, Nimal');
    // 20:00 UTC = 01:30 Colombo next day: still evening, not morning.
    expect(dayPart(new Date('2026-12-10T20:00:00Z'))).toBe('evening');
    // 23:30 UTC = 05:00 Colombo.
    expect(dayPart(new Date('2026-12-10T23:30:00Z'))).toBe('morning');
  });

  it('drops the comma when the name is unknown', () => {
    expect(greeting('', new Date('2026-12-10T01:30:00Z'))).toBe('Good morning');
  });
});

describe('V7 profile', () => {
  beforeEach(() => setupMock());
  afterEach(() => jest.useRealTimers());

  it('Appearance segmented control changes the theme mode', async () => {
    await renderWithProviders(
      <>
        <SettingsSection />
        <ModeProbe />
      </>,
    );
    expect(screen.getByTestId('mode-probe')).toHaveTextContent('light:light');
    await fireEvent.press(screen.getByRole('tab', { name: 'Dark' }));
    expect(screen.getByTestId('mode-probe')).toHaveTextContent('dark:dark');
    expect(screen.getByRole('tab', { name: 'Dark' })).toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'System' }));
    expect(screen.getByTestId('mode-probe')).toHaveTextContent(/^system:/);
    expect(screen.getByText('Coming soon')).toBeTruthy();
  });

  it('About this app shows the sample data line in mock mode', async () => {
    await renderWithProviders(<AboutSection />);
    expect(screen.getByTestId('sample-data-note')).toBeTruthy();
    expect(screen.getByText('Sample data mode — not real patients or appointments')).toBeTruthy();
    expect(screen.getByTestId('profile-credits')).toBeTruthy();
    expect(screen.getByTestId('profile-privacy')).toBeTruthy();
  });
});

describe('V7 count-up', () => {
  it('shows final values at once with reduce motion', async () => {
    await renderWithProviders(
      <TodaySummary name="Perera" date="2026-12-10" stats={{ appointments: 12, waiting: 4, completed: 7, avgConsult: 9 }} />,
    );
    expect(screen.getByTestId('stat-appointments')).toHaveTextContent('12');
    expect(screen.getByTestId('stat-waiting')).toHaveTextContent('4');
    expect(screen.getByTestId('stat-completed')).toHaveTextContent('7');
    expect(screen.getByTestId('stat-avg')).toHaveTextContent('9 min');
    expect(screen.getByText('Hello, Dr Perera')).toBeTruthy();
  });

  it('CountUpText in change mode also shows the final value', async () => {
    await renderWithProviders(<CountUpText value={3} mode="change" testID="n" />);
    expect(screen.getByTestId('n')).toHaveTextContent('3');
  });
});
