// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '@clerk/react';
import App from './App.jsx';
import { setAuthTokenProvider } from './api/client.js';
import { useDashboard } from './hooks/useDashboard.js';

vi.mock('@clerk/react', () => ({
  SignIn: () => <div data-testid="clerk-sign-in" />,
  SignUp: () => <div data-testid="clerk-sign-up" />,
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
  setAuthTokenProvider(null);
  vi.clearAllMocks();
});

beforeEach(() => {
  useDashboard.mockReturnValue(dashboardState());
});

describe('App authentication gate', () => {
  it('shows sign-in and lets signed-out users open sign-up without rendering the dashboard', () => {
    useAuth.mockReturnValue({ isLoaded: true, isSignedIn: false, getToken: vi.fn() });

    render(<App />);

    expect(screen.getByTestId('clerk-sign-in')).toBeTruthy();
    expect(screen.queryByTestId('dashboard-shell')).toBeNull();
    expect(useDashboard).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
    expect(screen.getByTestId('clerk-sign-up')).toBeTruthy();
    expect(screen.queryByTestId('clerk-sign-in')).toBeNull();
  });

  it('renders the existing dashboard only after Clerk reports a signed-in user', () => {
    useAuth.mockReturnValue({ isLoaded: true, isSignedIn: true, getToken: vi.fn() });

    render(<App />);

    expect(screen.getByTestId('dashboard-shell')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'All bookmarks' })).toBeTruthy();
    expect(useDashboard).toHaveBeenCalledOnce();
  });

  it('does not show auth or dashboard content before Clerk loads', () => {
    useAuth.mockReturnValue({ isLoaded: false, isSignedIn: false, getToken: vi.fn() });

    render(<App />);

    expect(screen.getByRole('status').textContent).toContain('Loading your account');
    expect(screen.queryByTestId('dashboard-shell')).toBeNull();
    expect(screen.queryByTestId('clerk-sign-in')).toBeNull();
  });
});
