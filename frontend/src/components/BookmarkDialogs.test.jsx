// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BookmarkFormDialog from './BookmarkFormDialog.jsx';
import DeleteConfirmationDialog from './DeleteConfirmationDialog.jsx';

afterEach(cleanup);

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
