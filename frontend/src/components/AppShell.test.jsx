// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AppShell from './AppShell.jsx';

vi.mock('@clerk/react', () => ({
  useUser: () => ({
    isLoaded: true,
    user: { fullName: 'Alex Example', primaryEmailAddress: { emailAddress: 'alex@example.com' } },
  }),
  useClerk: () => ({ signOut: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.body.style.userSelect = '';
  document.body.style.cursor = '';
});

function renderShell(overrides = {}) {
  return render(
    <AppShell
      collections={[]}
      selectedCollectionId=""
      favoritesSelected={false}
      onSelectAll={vi.fn()}
      onSelectFavorites={vi.fn()}
      onSelectCollection={vi.fn()}
      mobileMenuOpen={false}
      onAddToCollection={vi.fn()}
      onCreateCollection={vi.fn()}
      onRenameCollection={vi.fn()}
      onDeleteCollection={vi.fn()}
      collectionsLoading={false}
      collectionError=""
      onRetryCollections={vi.fn()}
      onCloseMenu={vi.fn()}
      onOpenMenu={vi.fn()}
      pageTitle="All bookmarks"
      {...overrides}
    >
      <p>Dashboard content</p>
    </AppShell>,
  );
}

describe('AppShell', () => {
  it('shows the Clerk account control alongside the bookmark action', () => {
    renderShell();

    expect(screen.getByRole('button', { name: 'Open account menu' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Add bookmark/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open account menu' }));
    expect(screen.getByText('Alex Example')).toBeTruthy();
    expect(screen.getByText('alex@example.com')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
    expect(screen.getByText('Appearance')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Privacy' }).getAttribute('href')).toBe('/privacy');
    expect(screen.getByRole('link', { name: 'Terms' }).getAttribute('href')).toBe('/terms');
  });

  it('opens the add-bookmark flow in Inbox without passing the click event', () => {
    const onAddToCollection = vi.fn();
    render(
      <AppShell
        collections={[]}
        selectedCollectionId=""
        favoritesSelected={false}
        onSelectAll={vi.fn()}
        onSelectFavorites={vi.fn()}
        onSelectCollection={vi.fn()}
        mobileMenuOpen={false}
        onAddToCollection={onAddToCollection}
        onCreateCollection={vi.fn()}
        onRenameCollection={vi.fn()}
        onDeleteCollection={vi.fn()}
        collectionsLoading={false}
        collectionError=""
        onRetryCollections={vi.fn()}
        onCloseMenu={vi.fn()}
        onOpenMenu={vi.fn()}
        pageTitle="All bookmarks"
      >
        <p>Dashboard content</p>
      </AppShell>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Add bookmark/ }));

    expect(onAddToCollection).toHaveBeenCalledOnce();
    expect(onAddToCollection).toHaveBeenCalledWith(null);
  });

  it('supports keyboard resizing and persists width within the allowed bounds', () => {
    renderShell();
    const separator = screen.getByRole('separator', { name: 'Resize sidebar' });

    expect(separator.getAttribute('aria-valuenow')).toBe('264');
    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(separator.getAttribute('aria-valuenow')).toBe('272');
    expect(window.localStorage.getItem('linkvault.sidebar.width')).toBe('272');

    fireEvent.keyDown(separator, { key: 'End' });
    expect(separator.getAttribute('aria-valuenow')).toBe('380');
    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(separator.getAttribute('aria-valuenow')).toBe('380');

    fireEvent.keyDown(separator, { key: 'Home' });
    expect(separator.getAttribute('aria-valuenow')).toBe('220');
    fireEvent.keyDown(separator, { key: 'ArrowLeft' });
    expect(separator.getAttribute('aria-valuenow')).toBe('220');
  });

  it('keeps the existing mobile navigation drawer available', () => {
    renderShell({ mobileMenuOpen: true });
    expect(screen.getByRole('dialog', { name: 'LinkVault navigation' })).toBeTruthy();
  });

  it('loads and clamps a stored desktop width', () => {
    window.localStorage.setItem('linkvault.sidebar.width', '500');
    renderShell();

    expect(screen.getByRole('separator', { name: 'Resize sidebar' }).getAttribute('aria-valuenow')).toBe('380');
  });

  it('resizes by pointer, suppresses selection while dragging, and restores body styles', () => {
    document.body.style.userSelect = 'text';
    document.body.style.cursor = 'default';
    renderShell();
    const separator = screen.getByRole('separator', { name: 'Resize sidebar' });

    fireEvent(separator, new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 264 }));
    expect(document.body.style.userSelect).toBe('none');
    expect(document.body.style.cursor).toBe('col-resize');

    fireEvent(window, new MouseEvent('pointermove', { clientX: 324 }));
    expect(separator.getAttribute('aria-valuenow')).toBe('324');
    fireEvent(window, new MouseEvent('pointermove', { clientX: 800 }));
    expect(separator.getAttribute('aria-valuenow')).toBe('380');

    fireEvent(window, new MouseEvent('pointerup'));
    expect(document.body.style.userSelect).toBe('text');
    expect(document.body.style.cursor).toBe('default');
  });
});
