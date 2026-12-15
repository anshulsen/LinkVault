import { useEffect } from 'react';

export default function DeleteConfirmationDialog({ bookmark, busy, error, onCancel, onConfirm }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [busy, onCancel]);

  if (!bookmark) return null;
  const label = bookmark.title?.trim() || bookmark.url;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onMouseDown={(event) => event.target === event.currentTarget && !busy && onCancel()}>
      <section role="dialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-lg text-red-700" aria-hidden="true">!</div>
        <h2 id="delete-title" className="mt-5 text-lg font-semibold text-ink">Delete this bookmark?</h2>
        <p className="mt-2 break-words text-sm leading-6 text-muted">“{label}” will be removed from your library. This can’t be undone.</p>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="mt-7 flex justify-end gap-3">
          <button type="button" disabled={busy} onClick={onCancel} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:bg-canvas disabled:opacity-50">Cancel</button>
          <button type="button" disabled={busy} onClick={onConfirm} className="rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60">
            {busy ? 'Deleting…' : 'Delete bookmark'}
          </button>
        </div>
      </section>
    </div>
  );
}
