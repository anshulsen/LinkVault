import { useEffect, useRef, useState } from 'react';
import { useDialogFocus } from '../hooks/useDialogFocus.js';

const INBOX_COLLECTION_ID = 'inbox';

function cleanOptional(value) {
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

export default function BookmarkFormDialog({
  bookmark,
  collections,
  defaultCollectionId,
  onClose,
  onSave,
}) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [collectionId, setCollectionId] = useState(INBOX_COLLECTION_ID);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const dialogRef = useRef(null);
  const editing = Boolean(bookmark);
  useDialogFocus(dialogRef, true, () => {
    if (!saving) onClose();
  });

  useEffect(() => {
    setUrl(bookmark?.url || '');
    setTitle(bookmark?.title || '');
    setDescription(bookmark?.description || '');
    setCollectionId(bookmark?.collectionId || defaultCollectionId || INBOX_COLLECTION_ID);
    setSaving(false);
    setError('');
    setFieldErrors({});
  }, [bookmark, defaultCollectionId]);


  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors({});

    const request = {
      url: url.trim(),
      title: cleanOptional(title),
      description: cleanOptional(description),
      collectionId: collectionId === INBOX_COLLECTION_ID ? null : collectionId || null,
      ...(editing
        ? {
            isFavorite: Boolean(bookmark.isFavorite),
            tagIds: (bookmark.tags || []).map((tag) => tag.id),
          }
        : {
            isFavorite: false,
            tagIds: [],
          }),
    };

    try {
      await onSave(request);
    } catch (saveError) {
      setError(saveError.message || 'Could not save this bookmark.');
      setFieldErrors(saveError.errors || {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-ink/40 p-3 sm:items-center sm:p-6" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="bookmark-form-title" tabIndex={-1} className="dialog-surface dialog-form-surface my-0 w-full max-w-xl p-4 sm:my-auto sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Your library</p>
            <h2 id="bookmark-form-title" className="mt-2 text-xl font-semibold tracking-tight text-ink">
              {editing ? 'Edit bookmark' : 'Save a link'}
            </h2>
            <p className="mt-1 text-sm text-muted">{editing ? 'Update the details or move it to another collection.' : 'We’ll look for a title and preview while we save it.'}</p>
          </div>
          <button type="button" disabled={saving} onClick={onClose} className="icon-button -mr-2 -mt-2" aria-label="Close dialog"><span aria-hidden="true">×</span></button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 sm:mt-7 sm:space-y-5">
          <div>
            <label htmlFor="bookmark-url" className="text-sm font-semibold text-ink">URL <span className="text-red-600">*</span></label>
            <input
              id="bookmark-url"
              type="url"
              required
              autoFocus
              data-dialog-initial
              maxLength={4096}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="Paste a link (https://...)"
              className="form-control mt-2"
              aria-invalid={Boolean(fieldErrors.url)}
              aria-describedby={fieldErrors.url ? 'bookmark-url-error' : undefined}
            />
            {fieldErrors.url && <p id="bookmark-url-error" className="mt-1.5 text-xs text-danger">{fieldErrors.url}</p>}
          </div>

          <div>
            <label htmlFor="bookmark-title" className="text-sm font-semibold text-ink">Title <span className="font-normal text-muted">(optional)</span></label>
            <input
              id="bookmark-title"
              type="text"
              maxLength={500}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Give your bookmark a title"
              className="form-control mt-2"
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? 'bookmark-title-error' : undefined}
            />
            {fieldErrors.title && <p id="bookmark-title-error" className="mt-1.5 text-xs text-danger">{fieldErrors.title}</p>}
          </div>

          <div>
            <label htmlFor="bookmark-description" className="text-sm font-semibold text-ink">Description <span className="font-normal text-muted">(optional)</span></label>
            <textarea
              id="bookmark-description"
              rows="3"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a short note about this link (optional)"
              className="form-control mt-2"
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={fieldErrors.description ? 'bookmark-description-error' : undefined}
            />
            {fieldErrors.description && <p id="bookmark-description-error" className="mt-1.5 text-xs text-danger">{fieldErrors.description}</p>}
          </div>

          <div>
            <label htmlFor="bookmark-collection" className="text-sm font-semibold text-ink">Collection</label>
            <select id="bookmark-collection" value={collectionId} onChange={(event) => setCollectionId(event.target.value)} className="form-control mt-2">
              <option value={INBOX_COLLECTION_ID}>Inbox</option>
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>{collection.name}</option>
              ))}
            </select>
          </div>

          {error && <p role="alert" className="rounded-control border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger">{error}</p>}

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end sm:pt-5">
            <button type="button" disabled={saving} onClick={onClose} className="button-secondary w-full sm:w-auto">Cancel</button>
            <button type="submit" disabled={saving || !url.trim()} className="button-primary w-full sm:w-auto">
              {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/40 border-t-current" aria-hidden="true" />}
              {saving ? 'Saving link…' : editing ? 'Save changes' : 'Save bookmark'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
