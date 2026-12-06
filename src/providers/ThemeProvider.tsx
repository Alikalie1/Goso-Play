import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

const THEME_STORAGE_KEY = 'goso:theme';

export type ThemeMode = 'system' | 'light' | 'dark';

type ThemeContextValue = {
  mode: ThemeMode;
  colorScheme: 'light' | 'dark';
  isLoading: boolean;
  error: string | null;
  setMode: (mode: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load your appearance setting.';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const colorScheme = mode === 'system' ? systemColorScheme ?? 'light' : mode;

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const storedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (active && isThemeMode(storedMode)) setModeState(storedMode);
      } catch (storageError: unknown) {
        if (active) setError(errorMessage(storageError));
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isLoading) return;

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.dataset.theme = mode;
    } else {
      Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);
    }
  }, [isLoading, mode]);

  const setMode = useCallback(async (nextMode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextMode);
      setError(null);
      setModeState(nextMode);
    } catch (storageError: unknown) {
      const message = errorMessage(storageError);
      setError(message);
      throw new Error(message);
    }
  }, []);

  const value = useMemo(
    () => ({ mode, colorScheme, isLoading, error, setMode }),
    [mode, colorScheme, isLoading, error, setMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useAppTheme must be used within ThemeProvider.');
  return context;
}
