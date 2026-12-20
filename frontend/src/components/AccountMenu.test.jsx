// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useClerk, useUser } from '@clerk/react';
import AccountMenu from './AccountMenu.jsx';
import ThemeProvider from './ThemeProvider.jsx';

vi.mock('@clerk/react', () => ({
  useUser: vi.fn(),
  useClerk: vi.fn(),
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.themePreference;
  vi.clearAllMocks();
});

beforeEach(() => {
  useUser.mockReturnValue({
    isLoaded: true,
    user: { fullName: 'Alex Example', primaryEmailAddress: { emailAddress: 'alex@example.com' } },
  });
  useClerk.mockReturnValue({ signOut: vi.fn() });
});

function renderAccountMenu() {
  return render(<ThemeProvider><AccountMenu /></ThemeProvider>);
}

describe('AccountMenu', () => {
  it('shows account details, signs out, and offers all appearance preferences', async () => {
    const signOut = vi.fn().mockResolvedValue(undefined);
    useClerk.mockReturnValue({ signOut });
    renderAccountMenu();

    fireEvent.click(screen.getByRole('button', { name: 'Open account menu' }));
    expect(screen.getByText('Alex Example')).toBeTruthy();
    expect(screen.getByText('alex@example.com')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Light' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'System' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(window.localStorage.getItem('linkvault.theme.preference')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(signOut).toHaveBeenCalledOnce();
  });

  it('loads a saved preference before displaying the account controls', () => {
    window.localStorage.setItem('linkvault.theme.preference', 'light');
    renderAccountMenu();

    fireEvent.click(screen.getByRole('button', { name: 'Open account menu' }));
    expect(screen.getByRole('radio', { name: 'Light' }).checked).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
