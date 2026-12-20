// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '@clerk/react';
import App from './App.jsx';
import { setAuthTokenProvider } from './api/client.js';
import { useDashboard } from './hooks/useDashboard.js';
import ThemeProvider from './components/ThemeProvider.jsx';

vi.mock('@clerk/react', () => ({
  SignIn: ({ routing, appearance }) => (
    <div
      data-testid="clerk-sign-in"
      data-routing={routing}
      data-primary-color={appearance?.variables?.colorPrimary}
      data-background-color={appearance?.variables?.colorBackground}
      data-input-class={appearance?.elements?.formFieldInput}
      data-primary-button-class={appearance?.elements?.formButtonPrimary}
      data-error-class={appearance?.elements?.formFieldError}
      data-card-class={appearance?.elements?.card}
      data-header-class={appearance?.elements?.header}
      data-footer-class={appearance?.elements?.footer}
      data-logo-class={appearance?.elements?.logoBox}
    />
  ),
  SignUp: ({ routing, appearance }) => (
    <div
      data-testid="clerk-sign-up"
      data-routing={routing}
      data-primary-color={appearance?.variables?.colorPrimary}
      data-background-color={appearance?.variables?.colorBackground}
      data-input-class={appearance?.elements?.formFieldInput}
      data-primary-button-class={appearance?.elements?.formButtonPrimary}
      data-error-class={appearance?.elements?.formFieldError}
      data-card-class={appearance?.elements?.card}
      data-header-class={appearance?.elements?.header}
      data-footer-class={appearance?.elements?.footer}
      data-logo-class={appearance?.elements?.logoBox}
    />
  ),
  useAuth: vi.fn(),
}));

vi.mock('./hooks/useDashboard.js', () => ({ useDashboard: vi.fn() }));

vi.mock('./components/AppShell.jsx', () => ({
  default: ({ children, pageTitle }) => (
    <section data-testid="dashboard-shell">
      <h1>{pageTitle}</h1>
      {children}
    </section>
  ),
}));

function dashboardState() {
  return {
    collections: [],
    collectionId: '',
    favorite: '',
    searchText: '',
    pagination: { page: 0, totalPages: 0, totalElements: 0 },
    activeFilterCount: 0,
    bookmarks: [],
    tags: [],
    tagIds: [],
    loading: false,
    error: null,
    collectionsLoading: false,
    collectionError: '',
    tagError: '',
    moreError: '',
    loadingMore: false,
    updatingFavorites: new Set(),
    refreshCollections: vi.fn(),
    setCollectionFilter: vi.fn(),
    setFavoriteFilter: vi.fn(),
    setSearch: vi.fn(),
    toggleTag: vi.fn(),
    clearFilters: vi.fn(),
    loadMore: vi.fn(),
    addCollection: vi.fn(),
    editCollection: vi.fn(),
    removeCollection: vi.fn(),
    addBookmark: vi.fn(),
    editBookmark: vi.fn(),
    removeBookmark: vi.fn(),
    toggleFavorite: vi.fn(),
  };
}

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
  setAuthTokenProvider(null);
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.clearAllMocks();
});

beforeEach(() => {
  useDashboard.mockReturnValue(dashboardState());
});

describe('App authentication gate', () => {
  it('serves the extension page publicly without waiting for a signed-in dashboard', () => {
    window.history.replaceState(null, '', '/?page=extension');
    useAuth.mockReturnValue({ isLoaded: false, isSignedIn: false, getToken: vi.fn() });

    render(<App />);

    expect(screen.getByRole('heading', { name: 'Keep the good finds. One click away.' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Download for Chrome' }).getAttribute('href')).toContain('/releases/download/browser-extension-v1.0.0/');
    expect(screen.getByText('Coming Soon')).toBeTruthy();
    expect(screen.getByText(/manifest\.json/)).toBeTruthy();
    expect(useDashboard).not.toHaveBeenCalled();
  });

  it('serves legal pages publicly before Clerk finishes loading', () => {
    useAuth.mockReturnValue({ isLoaded: false, isSignedIn: false, getToken: vi.fn() });
    window.history.replaceState(null, '', '/privacy');

    const { rerender } = render(<ThemeProvider><App /></ThemeProvider>);

    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Terms' })).toBeTruthy();
    expect(screen.queryByTestId('clerk-sign-in')).toBeNull();
    expect(useDashboard).not.toHaveBeenCalled();

    window.history.replaceState(null, '', '/terms');
    rerender(<ThemeProvider><App /></ThemeProvider>);

    expect(screen.getByRole('heading', { name: 'Terms of Service' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Privacy' })).toBeTruthy();
    expect(useDashboard).not.toHaveBeenCalled();
  });

  it('shows sign-in and lets signed-out users open sign-up without rendering the dashboard', () => {
    useAuth.mockReturnValue({ isLoaded: true, isSignedIn: false, getToken: vi.fn() });

    render(<App />);

    const signIn = screen.getByTestId('clerk-sign-in');
    expect(signIn.dataset.routing).toBe('hash');
    expect(signIn.dataset.primaryColor).toBe('rgb(var(--color-accent))');
    expect(signIn.dataset.backgroundColor).toBe('rgb(var(--color-surface))');
    expect(signIn.dataset.inputClass).toContain('rounded-control');
    expect(signIn.dataset.primaryButtonClass).toContain('bg-accent');
    expect(signIn.dataset.primaryButtonClass).toContain('text-[rgb(var(--color-canvas))]');
    expect(signIn.dataset.errorClass).toContain('text-danger');
    expect(signIn.dataset.cardClass).toContain('border-0');
    expect(signIn.dataset.headerClass).toBe('hidden');
    expect(signIn.dataset.footerClass).toBe('hidden');
    expect(signIn.dataset.logoClass).toBe('hidden');
    expect(screen.getByRole('region', { name: 'LinkVault authentication' }).className).toContain('max-w-[420px]');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy();
    expect(screen.getAllByText('LinkVault')).toHaveLength(1);
    expect(screen.queryByText(/New to LinkVault/)).toBeNull();
    expect(screen.queryByRole('link', { name: 'Explore LinkVault for Chrome' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Privacy' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Terms' })).toBeNull();
    expect(screen.queryByTestId('dashboard-shell')).toBeNull();
    expect(useDashboard).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
    const signUp = screen.getByTestId('clerk-sign-up');
    expect(signUp.dataset.routing).toBe('hash');
    expect(signUp.dataset.primaryColor).toBe('rgb(var(--color-accent))');
    expect(signUp.dataset.backgroundColor).toBe('rgb(var(--color-surface))');
    expect(signUp.dataset.inputClass).toContain('rounded-control');
    expect(signUp.dataset.primaryButtonClass).toContain('bg-accent');
    expect(signUp.dataset.errorClass).toContain('text-danger');
    expect(signUp.dataset.headerClass).toBe('hidden');
    expect(signUp.dataset.footerClass).toBe('hidden');
    expect(signUp.dataset.logoClass).toBe('hidden');
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeTruthy();
    expect(screen.queryByTestId('clerk-sign-in')).toBeNull();
    expect(window.location.search).toBe('?auth=sign-up');

    fireEvent.click(screen.getByRole('button', { name: 'Sign in instead' }));
    expect(screen.getByTestId('clerk-sign-in').dataset.routing).toBe('hash');
    expect(window.location.search).toBe('?auth=sign-in');
  });

  it('opens sign-up on direct navigation and keeps it after a page reload', () => {
    window.history.replaceState(null, '', '/?auth=sign-up');
    useAuth.mockReturnValue({ isLoaded: true, isSignedIn: false, getToken: vi.fn() });

    const { unmount } = render(<App />);
    expect(screen.getByTestId('clerk-sign-up').dataset.routing).toBe('hash');
    unmount();

    render(<App />);
    expect(screen.getByTestId('clerk-sign-up').dataset.routing).toBe('hash');
    expect(screen.queryByTestId('clerk-sign-in')).toBeNull();
  });

  it('renders the existing dashboard only after Clerk reports a signed-in user', () => {
    useAuth.mockReturnValue({ isLoaded: true, isSignedIn: true, getToken: vi.fn() });

    render(<App />);

    expect(screen.getByTestId('dashboard-shell')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'All bookmarks' })).toBeTruthy();
    expect(useDashboard).toHaveBeenCalledOnce();
  });

  it('welcomes a new user with an empty bookmark library', () => {
    useAuth.mockReturnValue({ isLoaded: true, isSignedIn: true, getToken: vi.fn() });
    useDashboard.mockReturnValue(dashboardState());

    render(<App />);

    expect(screen.getByRole('heading', { name: 'Your library is waiting.' })).toBeTruthy();
    expect(screen.getByText('Every great collection starts somewhere.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save your first bookmark' })).toBeTruthy();
  });

  it('delays account loading feedback while keeping auth and dashboard content hidden', () => {
    vi.useFakeTimers();
    useAuth.mockReturnValue({ isLoaded: false, isSignedIn: false, getToken: vi.fn() });

    render(<App />);

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByTestId('dashboard-shell')).toBeNull();
    expect(screen.queryByTestId('clerk-sign-in')).toBeNull();

    act(() => vi.advanceTimersByTime(249));
    expect(screen.queryByRole('status')).toBeNull();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('status').textContent).toContain('Loading your account');
    expect(screen.queryByTestId('dashboard-shell')).toBeNull();
    expect(screen.queryByTestId('clerk-sign-in')).toBeNull();
  });

  it('cancels the loading indicator when Clerk resolves before the delay', () => {
    vi.useFakeTimers();
    useAuth.mockReturnValue({ isLoaded: false, isSignedIn: false, getToken: vi.fn() });

    const { rerender } = render(<App />);
    expect(screen.queryByRole('status')).toBeNull();

    useAuth.mockReturnValue({ isLoaded: true, isSignedIn: false, getToken: vi.fn() });
    rerender(<App />);

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('clerk-sign-in')).toBeTruthy();
    act(() => vi.advanceTimersByTime(250));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
