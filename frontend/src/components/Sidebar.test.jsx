// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Sidebar from './Sidebar.jsx';

afterEach(cleanup);

const collection = { id: 'collection-1', name: 'Reading', description: null };

function renderSidebar(overrides = {}) {
  return render(
    <Sidebar
      collections={[collection]}
      selectedCollectionId=""
      favoritesSelected={false}
      mobileOpen={false}
      onSelectAll={vi.fn()}
      onSelectFavorites={vi.fn()}
      onSelectCollection={vi.fn()}
      onAddToCollection={vi.fn()}
      onCreateCollection={vi.fn()}
      onRenameCollection={vi.fn()}
      onDeleteCollection={vi.fn()}
      collectionsLoading={false}
      collectionError=""
      onRetryCollections={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />,
  );
}

describe('collection sidebar actions', () => {
  it('links to the public browser extension page', () => {
    renderSidebar();
    expect(screen.getByRole('link', { name: 'Get the Chrome extension' }).getAttribute('href')).toBe('/?page=extension');
  });

  it('offers a first-collection action when the collection list is empty', () => {
    const onCreateCollection = vi.fn();
    renderSidebar({ collections: [], onCreateCollection });

    expect(screen.getByText('No collections yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Create your first collection' }));
    expect(onCreateCollection).toHaveBeenCalledOnce();
  });

  it('exposes create and Inbox bookmark actions', () => {
    const onCreateCollection = vi.fn();
    const onAddToCollection = vi.fn();
    renderSidebar({ onCreateCollection, onAddToCollection });

    fireEvent.click(screen.getByRole('button', { name: 'Create collection' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add a bookmark to Inbox' }));

    expect(onCreateCollection).toHaveBeenCalledOnce();
    expect(onAddToCollection).toHaveBeenCalledOnce();
    expect(onAddToCollection).toHaveBeenCalledWith(null);
  });

  it('offers rename and delete actions in the mobile navigation', () => {
    const onRenameCollection = vi.fn();
    const onDeleteCollection = vi.fn();
    const onClose = vi.fn();
    renderSidebar({ mobileOpen: true, onRenameCollection, onDeleteCollection, onClose });

    const navigation = screen.getByRole('dialog', { name: 'LinkVault navigation' });
    const mobile = within(navigation);
    fireEvent.click(mobile.getByRole('button', { name: 'Actions for Reading' }));
    fireEvent.click(mobile.getByRole('button', { name: 'Rename' }));

    expect(onRenameCollection).toHaveBeenCalledWith(collection);
    expect(onClose).toHaveBeenCalledOnce();
  });
});
