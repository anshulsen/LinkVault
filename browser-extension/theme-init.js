try {
  const savedPreference = localStorage.getItem('linkvault.extension.theme');
  const preference = ['light', 'dark', 'system'].includes(savedPreference) ? savedPreference : 'system';
  const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

  document.documentElement.dataset.themePreference = preference;
  document.documentElement.dataset.theme = preference === 'system'
    ? (systemDark ? 'dark' : 'light')
    : preference;
} catch {
  document.documentElement.dataset.themePreference = 'system';
  document.documentElement.dataset.theme = 'light';
}
