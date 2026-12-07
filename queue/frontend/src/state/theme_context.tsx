import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { THEME_STORAGE_KEY } from '../config/api_config';

type Theme = 'light' | 'dark';

interface ThemeApi {
  theme: Theme;
  toggle_theme: () => void;
}

const ThemeContext = createContext<ThemeApi | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, set_theme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  );

  const toggle_theme = useCallback(() => {
    set_theme((current) => {
      const next: Theme = current === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        return next;
      }
      return next;
    });
  }, []);

  const api = useMemo(() => ({ theme, toggle_theme }), [theme, toggle_theme]);
  return <ThemeContext.Provider value={api}>{children}</ThemeContext.Provider>;
}

export function use_theme(): ThemeApi {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('use_theme needs ThemeProvider');
  return context;
}
