import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { motion, type Motion } from './motion';
import { palettes, type ColorScheme, type ThemeColors } from './palette';
import { elevations, fontFamily, iconSize, radius, spacing, touch, typography, type Elevation } from './tokens';

export type ThemeMode = 'system' | 'light' | 'dark';
export const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];
export const THEME_STORAGE_KEY = 'ayucare.theme';

export type AppTheme = {
  scheme: ColorScheme;
  colors: ThemeColors;
  elevation: Elevation;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  fontFamily: typeof fontFamily;
  touch: typeof touch;
  iconSize: typeof iconSize;
  motion: Motion;
};

export type ThemeContextValue = AppTheme & {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** False until the saved mode has been read. */
  ready: boolean;
};

function buildTheme(scheme: ColorScheme): AppTheme {
  return {
    scheme,
    colors: palettes[scheme],
    elevation: elevations[scheme],
    spacing,
    radius,
    typography,
    fontFamily,
    touch,
    iconSize,
    motion,
  };
}

/** One frozen object per scheme so memoized styles stay stable. */
export const themes: Record<ColorScheme, AppTheme> = { light: buildTheme('light'), dark: buildTheme('dark') };

const noop = () => undefined;
const ThemeContext = createContext<ThemeContextValue>({ ...themes.light, mode: 'system', setMode: noop, ready: true });

export function isThemeMode(v: unknown): v is ThemeMode {
  return v === 'system' || v === 'light' || v === 'dark';
}

export function resolveScheme(mode: ThemeMode, system: string | null | undefined): ColorScheme {
  if (mode === 'light' || mode === 'dark') return mode;
  return system === 'dark' ? 'dark' : 'light';
}

/** Next mode for the toggle: system -> light -> dark -> system. */
export function nextThemeMode(mode: ThemeMode): ThemeMode {
  const i = THEME_MODES.indexOf(mode);
  return THEME_MODES[(i + 1) % THEME_MODES.length] ?? 'system';
}

export type ThemeProviderProps = {
  children: ReactNode;
  /** Skip reading storage and start from this mode (tests, previews). */
  initialMode?: ThemeMode;
  /** Render the status bar and set the system background (root only). */
  manageSystemUI?: boolean;
};

/** App theme: System / Light / Dark, persisted in AsyncStorage. */
export function ThemeProvider({ children, initialMode, manageSystemUI = false }: ThemeProviderProps) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(initialMode ?? 'system');
  const [ready, setReady] = useState(initialMode !== undefined);

  useEffect(() => {
    if (initialMode !== undefined) return;
    let alive = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (alive && isThemeMode(saved)) setModeState(saved);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [initialMode]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const scheme = resolveScheme(mode, system);

  useEffect(() => {
    if (!manageSystemUI) return;
    SystemUI.setBackgroundColorAsync(palettes[scheme].background).catch(() => undefined);
  }, [manageSystemUI, scheme]);

  const value = useMemo<ThemeContextValue>(() => ({ ...themes[scheme], mode, setMode, ready }), [scheme, mode, setMode, ready]);

  return (
    <ThemeContext.Provider value={value}>
      {manageSystemUI ? <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} /> : null}
      {children}
    </ThemeContext.Provider>
  );
}

/** Forces a scheme for a subtree (gallery previews). Mode and setMode still come from the parent. */
export function ThemeScope({ scheme, children }: { scheme: ColorScheme; children: ReactNode }) {
  const parent = useContext(ThemeContext);
  const value = useMemo<ThemeContextValue>(
    () => ({ ...themes[scheme], mode: parent.mode, setMode: parent.setMode, ready: parent.ready }),
    [scheme, parent.mode, parent.setMode, parent.ready],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Current theme. Outside a provider it falls back to the light theme. */
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

type NamedStyles = { readonly [key: string]: ViewStyle | TextStyle | ImageStyle };

/**
 * Declares a theme-based style factory at module level (keeps style literal types):
 * `const useStyles = createThemedStyles((t) => ({ card: { backgroundColor: t.colors.surface } }));`
 * then inside the component: `const styles = useStyles();`
 */
export function createThemedStyles<T extends NamedStyles>(factory: (theme: AppTheme) => T): () => T {
  return function useStyles() {
    return useThemedStyles(factory);
  };
}

/** Builds a StyleSheet from the theme, memoized per scheme. Pass a module-level factory. */
export function useThemedStyles<T extends NamedStyles>(factory: (theme: AppTheme) => T): T {
  const theme = useTheme();
  const base = themes[theme.scheme];
  return useMemo(() => StyleSheet.create(factory(base)), [base, factory]);
}
