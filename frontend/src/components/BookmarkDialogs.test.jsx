// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BookmarkFormDialog from './BookmarkFormDialog.jsx';
import DeleteConfirmationDialog from './DeleteConfirmationDialog.jsx';
import ThemePreferencePicker from './ThemePreferencePicker.jsx';
import ThemeProvider from './ThemeProvider.jsx';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.themePreference;
});

const bookmark = {
  id: 'bookmark-1',
  url: 'https://example.com/article',
  title: 'Example article',
  description: null,
  collectionId: null,
  tags: [],
  isFavorite: false,
};

describe('bookmark dialogs', () => {
  it('traps focus in the form and closes with Escape', () => {
    const onClose = vi.fn();
    render(
      <>
        <button type="button">Open form</button>
        <BookmarkFormDialog
          bookmark={null}
          collections={[]}
          defaultCollectionId={null}
          onClose={onClose}
          onSave={vi.fn()}
        />
      </>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Save a link' });
    const url = screen.getByLabelText(/URL/);
    expect(document.activeElement).toBe(url);

    const lastFocusable = screen.getByRole('button', { name: 'Cancel' });
    const firstFocusable = screen.getByRole('button', { name: 'Close dialog' });
    lastFocusable.focus();
    fireEvent.keyDown(lastFocusable, { key: 'Tab' });
    expect(document.activeElement).toBe(firstFocusable);

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('uses production placeholders, themed controls, and a real Inbox selection', () => {
    render(
      <ThemeProvider>
        <ThemePreferencePicker />
        <BookmarkFormDialog
          bookmark={null}
          collections={[{ id: 'collection-1', name: 'Reading' }]}
          defaultCollectionId={null}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />
      </ThemeProvider>,
    );

    const url = screen.getByLabelText(/URL/);
    const title = screen.getByLabelText(/Title/);
    const description = screen.getByLabelText(/Description/);
    const collection = screen.getByLabelText('Collection');

    expect(url.placeholder).toBe('Paste a link (https://...)');
    expect(title.placeholder).toBe('Give your bookmark a title');
    expect(description.placeholder).toBe('Add a short note about this link (optional)');
    expect(collection.value).toBe('inbox');
    expect(collection.options[0].textContent).toBe('Inbox');
    expect(screen.getByRole('dialog').classList.contains('dialog-form-surface')).toBe(true);
    expect(screen.getByRole('button', { name: 'Cancel' }).classList.contains('w-full')).toBe(true);
    expect(screen.getByRole('button', { name: 'Save bookmark' }).classList.contains('w-full')).toBe(true);
    [url, title, description, collection].forEach((control) => {
      expect(control.classList.contains('form-control')).toBe(true);
      expect(control.classList.contains('bg-white')).toBe(false);
    });

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    fireEvent.click(screen.getByRole('radio', { name: 'System' }));
    expect(document.documentElement.dataset.themePreference).toBe('system');
  });

  it('saves a new bookmark to Inbox and submits the entered values', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <BookmarkFormDialog
        bookmark={null}
        collections={[]}
        defaultCollectionId={null}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText(/URL/), { target: { value: 'https://example.com/new' } });
    fireEvent.change(screen.getByLabelText(/Title/), { target: { value: 'New bookmark' } });
    fireEvent.change(screen.getByLabelText(/Description/), { target: { value: 'A short note' } });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));

    await waitFor(() => expect(onSave).toHaveBeenCalledWith({
      url: 'https://example.com/new',
      title: 'New bookmark',
      description: 'A short note',
      collectionId: null,
      isFavorite: false,
      tagIds: [],
    }));
  });

  it('prepopulates and saves edits without losing the selected collection or tags', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const editingBookmark = {
      ...bookmark,
      title: 'Existing title',
      description: 'Existing note',
      collectionId: 'collection-1',
      isFavorite: true,
      tags: [{ id: 'tag-1' }],
    };
    render(
      <BookmarkFormDialog
        bookmark={editingBookmark}
        collections={[{ id: 'collection-1', name: 'Reading' }]}
        defaultCollectionId={null}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    expect(screen.getByLabelText('Collection').value).toBe('collection-1');
    fireEvent.change(screen.getByLabelText(/Title/), { target: { value: 'Updated title' } });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));

    await waitFor(() => expect(onSave).toHaveBeenCalledWith({
      url: 'https://example.com/article',
      title: 'Updated title',
      description: 'Existing note',
      collectionId: 'collection-1',
      isFavorite: true,
      tagIds: ['tag-1'],
    }));
  });

  it('does not close the delete confirmation with Escape while busy', () => {
    const onCancel = vi.fn();
    render(
      <DeleteConfirmationDialog
        bookmark={bookmark}
        busy
        error=""
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Delete this bookmark?' });
    expect(screen.getByRole('button', { name: 'Cancel' }).disabled).toBe(true);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onCancel).not.toHaveBeenCalled();
  });
});
