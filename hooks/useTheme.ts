import { useEffect, useMemo, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'salespro_theme_mode';
const THEME_EVENT = 'salespro-theme-change';

const getInitialTheme = (): ThemeMode => {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(THEME_KEY);
  return saved === 'dark' ? 'dark' : 'light';
};

const applyThemeToDocument = (theme: ThemeMode) => {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.classList.toggle('dark', theme === 'dark');
};

export const useTheme = () => {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
    window.localStorage.setItem(THEME_KEY, theme);
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }));
  }, [theme]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_KEY) {
        setThemeState(event.newValue === 'dark' ? 'dark' : 'light');
      }
    };
    const onThemeChange = (event: Event) => {
      const customEvent = event as CustomEvent<ThemeMode>;
      if (customEvent.detail) {
        setThemeState(customEvent.detail);
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(THEME_EVENT, onThemeChange);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(THEME_EVENT, onThemeChange);
    };
  }, []);

  const setTheme = (value: ThemeMode) => setThemeState(value);
  const toggleTheme = () => setThemeState(prev => (prev === 'light' ? 'dark' : 'light'));

  return useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme
    }),
    [theme]
  );
};
