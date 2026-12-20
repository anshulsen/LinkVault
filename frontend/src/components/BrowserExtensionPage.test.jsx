// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import BrowserExtensionPage from './BrowserExtensionPage.jsx';
import ThemeProvider from './ThemeProvider.jsx';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dataset.theme = 'light';
  document.documentElement.dataset.themePreference = 'system';
});

describe('BrowserExtensionPage', () => {
  it('includes the direct download, installation steps, feature highlights, and real UI previews', () => {
    render(<ThemeProvider><BrowserExtensionPage /></ThemeProvider>);

    expect(screen.getByRole('link', { name: 'Download for Chrome' }).getAttribute('href'))
      .toBe('https://github.com/anshulsen/LinkVault/releases/download/browser-extension-v1.0.0/linkvault-chrome-extension-v1.0.0.zip');
    expect(screen.getByText('Chrome Web Store', { selector: 'span' }).parentElement.textContent).toContain('Coming Soon');
    expect(screen.getByText(/chrome:\/\/extensions/)).toBeTruthy();
    expect(screen.getByText(/Load unpacked/)).toBeTruthy();
    expect(screen.getByAltText(/popup in Light theme/)).toBeTruthy();
    expect(screen.getByAltText(/popup in Dark theme/)).toBeTruthy();
    expect(screen.getByText('Skip duplicates')).toBeTruthy();
    expect(screen.getByText('Keep links organized')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Privacy' }).getAttribute('href')).toBe('/privacy');
    expect(screen.getByRole('link', { name: 'Terms' }).getAttribute('href')).toBe('/terms');
  });

  it('persists Light, Dark, and System preference changes through the dashboard theme provider', () => {
    render(<ThemeProvider><BrowserExtensionPage /></ThemeProvider>);

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(window.localStorage.getItem('linkvault.theme.preference')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    fireEvent.click(screen.getByRole('radio', { name: 'Light' }));
    expect(window.localStorage.getItem('linkvault.theme.preference')).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');

    fireEvent.click(screen.getByRole('radio', { name: 'System' }));
    expect(window.localStorage.getItem('linkvault.theme.preference')).toBe('system');
    expect(document.documentElement.dataset.themePreference).toBe('system');
  });
});
