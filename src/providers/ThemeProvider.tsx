import { createContext, useContext, useMemo } from 'react';

export type ThemeMode = 'dark';

type ThemeContextValue = {
  mode: 'dark';
  colorScheme: 'dark';
  isLoading: false;
  error: null;
  setMode: (mode: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const value = useMemo(() => ({
    mode: 'dark' as const,
    colorScheme: 'dark' as const,
    isLoading: false as const,
    error: null,
    setMode: async (_mode: ThemeMode) => {},
  }), []);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useAppTheme must be used within ThemeProvider.');
  return context;
}
