import { useRef } from 'react';
import { useDialogFocus } from '../hooks/useDialogFocus.js';

export default function DeleteCollectionDialog({ collection, busy, error, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  useDialogFocus(dialogRef, Boolean(collection), () => {
    if (!busy) onCancel();
  });

  if (!collection) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4"
      onMouseDown={(event) => event.target === event.currentTarget && !busy && onCancel()}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-collection-title"
        tabIndex={-1}
        className="dialog-surface max-w-md p-6 sm:p-7"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-card bg-danger-soft text-lg font-semibold text-danger" aria-hidden="true">!</div>
        <h2 id="delete-collection-title" className="mt-5 text-lg font-semibold text-ink">Delete this collection?</h2>
        <p className="mt-2 break-words text-sm leading-6 text-muted">
          <span className="font-semibold text-ink">{collection.name}</span> will be deleted. Its bookmarks will be preserved and moved to Inbox.
        </p>
        {error && <p role="alert" className="mt-4 rounded-control border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" disabled={busy} onClick={onCancel} className="button-secondary">Cancel</button>
          <button type="button" disabled={busy} onClick={onConfirm} className="inline-flex min-h-11 items-center justify-center rounded-control bg-danger px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-motion-fast hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? 'Deleting…' : 'Delete collection'}
          </button>
        </div>
      </section>
    </div>
  );
}
