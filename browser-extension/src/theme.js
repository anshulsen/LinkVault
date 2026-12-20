export const THEME_STORAGE_KEY = 'linkvault.extension.theme';
export const THEME_PREFERENCES = ['light', 'dark', 'system'];

export function getThemePreference(storage = globalThis.localStorage) {
  try {
    const preference = storage?.getItem(THEME_STORAGE_KEY);
    return THEME_PREFERENCES.includes(preference) ? preference : 'system';
  } catch {
    return 'system';
  }
}

export function resolveTheme(preference, systemPrefersDark = false) {
  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';
  return systemPrefersDark ? 'dark' : 'light';
}

export function applyTheme(preference, root = globalThis.document?.documentElement, systemPrefersDark = false) {
  if (!root) return;
  root.dataset.themePreference = preference;
  root.dataset.theme = resolveTheme(preference, systemPrefersDark);
}

export function saveThemePreference(preference, storage = globalThis.localStorage) {
  if (!THEME_PREFERENCES.includes(preference)) return false;
  try {
    storage?.setItem(THEME_STORAGE_KEY, preference);
    return true;
  } catch {
    return false;
  }
}
