// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DeleteCollectionDialog from './DeleteCollectionDialog.jsx';

afterEach(cleanup);

describe('DeleteCollectionDialog', () => {
  it('explains that bookmarks are preserved and confirms deletion', () => {
    const onConfirm = vi.fn();
    render(
      <DeleteCollectionDialog
        collection={{ id: 'collection-1', name: 'Reading' }}
        busy={false}
        error=""
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText(/bookmarks will be preserved and moved to Inbox/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete collection' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('shows deletion errors and prevents duplicate confirmation while busy', () => {
    const onConfirm = vi.fn();
    render(
      <DeleteCollectionDialog
        collection={{ id: 'collection-1', name: 'Reading' }}
        busy
        error="Could not delete the collection."
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Could not delete the collection.');
    const deleteButton = screen.getByRole('button', { name: 'Deleting…' });
    expect(deleteButton.disabled).toBe(true);
    fireEvent.click(deleteButton);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
