// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import LegalPage from './LegalPage.jsx';
import ThemeProvider from './ThemeProvider.jsx';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dataset.theme = 'light';
  document.documentElement.dataset.themePreference = 'system';
});

function renderLegalPage(page) {
  return render(<ThemeProvider><LegalPage page={page} /></ThemeProvider>);
}

describe('LegalPage', () => {
  it('explains actual data handling and exposes the privacy contact and controls', () => {
    renderLegalPage('privacy');

    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeTruthy();
    expect(screen.getByText(/Clerk handles sign-in and session information/)).toBeTruthy();
    expect(screen.getByText(/Vercel, its API runs on Microsoft Azure, and bookmark data is stored in Supabase-hosted PostgreSQL/)).toBeTruthy();
    expect(screen.getByText(/does not offer account-wide deletion/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'LinkVault project issue tracker' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Terms' }).getAttribute('href')).toBe('/terms');
  });

  it('shows terms and lets visitors choose Light, Dark, or System themes', () => {
    renderLegalPage('terms');

    expect(screen.getByRole('heading', { name: 'Terms of Service' })).toBeTruthy();
    expect(screen.getByText(/You keep ownership of bookmarks and other content you submit/)).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(window.localStorage.getItem('linkvault.theme.preference')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    fireEvent.click(screen.getByRole('radio', { name: 'System' }));
    expect(window.localStorage.getItem('linkvault.theme.preference')).toBe('system');
    expect(document.documentElement.dataset.themePreference).toBe('system');
  });
});
