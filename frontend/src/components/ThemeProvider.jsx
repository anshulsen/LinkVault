import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';

const THEME_STORAGE_KEY = 'linkvault.theme.preference';
const VALID_PREFERENCES = new Set(['light', 'dark', 'system']);
const ThemeContext = createContext({ preference: 'system', setPreference: () => {} });

function readStoredPreference() {
  try {
    const preference = window.localStorage.getItem(THEME_STORAGE_KEY);
    return VALID_PREFERENCES.has(preference) ? preference : 'system';
  } catch {
    return 'system';
  }
}

function resolveTheme(preference) {
  if (preference !== 'system') return preference;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(preference) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.themePreference = preference;
  document.documentElement.dataset.theme = resolveTheme(preference);
}

export function useThemePreference() {
  return useContext(ThemeContext);
}

export default function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(readStoredPreference);

  const setPreference = useCallback((nextPreference) => {
    if (!VALID_PREFERENCES.has(nextPreference)) return;
    setPreferenceState(nextPreference);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextPreference);
    } catch {
      // The theme remains usable for this session when storage is unavailable.
    }
  }, []);

  useLayoutEffect(() => {
    applyTheme(preference);
    if (preference !== 'system' || !window.matchMedia) return undefined;

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const updateTheme = () => applyTheme('system');
    media.addEventListener?.('change', updateTheme);
    return () => media.removeEventListener?.('change', updateTheme);
  }, [preference]);

  const value = useMemo(() => ({ preference, setPreference }), [preference, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
