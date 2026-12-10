import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeToggle } from '@/components';
import { darkColors, lightColors, nextThemeMode, resolveScheme, THEME_STORAGE_KEY, ThemeProvider, useTheme, type ThemeMode } from '@/theme';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: jest.fn(() => 'light') }));
const mockScheme = jest.requireMock<{ default: jest.Mock<string | null, []> }>('react-native/Libraries/Utilities/useColorScheme').default;

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

function Probe() {
  const { mode, scheme, colors, ready } = useTheme();
  return <Text testID="probe">{`${mode}|${scheme}|${colors.background}|${ready ? 'ready' : 'loading'}`}</Text>;
}

async function renderTheme(initialMode?: ThemeMode) {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialMode={initialMode}>
        <Probe />
        <ThemeToggle />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

const probe = () => String(screen.getByTestId('probe').props.children);

beforeEach(async () => {
  await AsyncStorage.clear();
  mockScheme.mockReturnValue('light');
});

describe('theme helpers', () => {
  it('cycles system -> light -> dark -> system', () => {
    expect(nextThemeMode('system')).toBe('light');
    expect(nextThemeMode('light')).toBe('dark');
    expect(nextThemeMode('dark')).toBe('system');
  });

  it('resolves the scheme from mode and system setting', () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
  });
});

describe('ThemeProvider', () => {
  it('falls back to the light theme without a provider', async () => {
    await render(<Probe />);
    expect(probe()).toBe(`system|light|${lightColors.background}|ready`);
  });

  it('follows the system scheme in system mode', async () => {
    mockScheme.mockReturnValue('dark');
    await renderTheme();
    await screen.findByText(`system|dark|${darkColors.background}|ready`);
  });

  it('restores the saved mode', async () => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, 'dark');
    await renderTheme();
    await screen.findByText(`dark|dark|${darkColors.background}|ready`);
  });

  it('ignores an invalid saved value', async () => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, 'purple');
    await renderTheme();
    await screen.findByText(`system|light|${lightColors.background}|ready`);
  });

  it('ThemeToggle cycles modes, persists them and labels the current mode', async () => {
    await renderTheme();
    await screen.findByText(/\|ready$/);
    expect(screen.getByRole('button', { name: 'Appearance: System' })).toBeTruthy();

    await fireEvent.press(screen.getByTestId('theme-toggle'));
    expect(screen.getByRole('button', { name: 'Appearance: Light' })).toBeTruthy();
    expect(probe()).toMatch(/^light\|light\|/);

    await fireEvent.press(screen.getByTestId('theme-toggle'));
    expect(screen.getByRole('button', { name: 'Appearance: Dark' })).toBeTruthy();
    expect(probe()).toMatch(/^dark\|dark\|/);
    await act(async () => undefined);
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await fireEvent.press(screen.getByTestId('theme-toggle'));
    expect(screen.getByRole('button', { name: 'Appearance: System' })).toBeTruthy();
    await act(async () => undefined);
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('system');
  });

  it('initialMode skips storage', async () => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, 'light');
    await renderTheme('dark');
    expect(probe()).toBe(`dark|dark|${darkColors.background}|ready`);
  });
});
