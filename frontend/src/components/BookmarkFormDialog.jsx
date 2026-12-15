import { useEffect, useState } from 'react';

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
  const [collectionId, setCollectionId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const editing = Boolean(bookmark);

  useEffect(() => {
    setUrl(bookmark?.url || '');
    setTitle(bookmark?.title || '');
    setDescription(bookmark?.description || '');
    setCollectionId(bookmark?.collectionId || defaultCollectionId || '');
    setSaving(false);
    setError('');
    setFieldErrors({});
  }, [bookmark, defaultCollectionId]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [saving, onClose]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors({});

    const request = {
      url: url.trim(),
      title: cleanOptional(title),
      description: cleanOptional(description),
      collectionId: collectionId || null,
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

  const inputClass = 'mt-2 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm text-ink outline-none transition placeholder:text-[#a5aaa1] focus:border-accent focus:ring-4 focus:ring-accent/10';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/40 p-3 sm:p-6" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="bookmark-form-title" className="my-auto w-full max-w-xl rounded-3xl bg-white p-5 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Your library</p>
            <h2 id="bookmark-form-title" className="mt-2 text-xl font-semibold tracking-tight text-ink">
              {editing ? 'Edit bookmark' : 'Save a link'}
            </h2>
            <p className="mt-1 text-sm text-muted">{editing ? 'Update the details or move it to another collection.' : 'We’ll look for a title and preview while we save it.'}</p>
          </div>
          <button type="button" disabled={saving} onClick={onClose} className="rounded-xl p-2 text-muted transition hover:bg-canvas hover:text-ink disabled:opacity-50" aria-label="Close dialog">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label htmlFor="bookmark-url" className="text-sm font-semibold text-ink">URL <span className="text-red-600">*</span></label>
            <input
              id="bookmark-url"
              type="url"
              required
              autoFocus
              maxLength={4096}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com/article"
              className={`${inputClass} ${fieldErrors.url ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : ''}`}
              aria-invalid={Boolean(fieldErrors.url)}
              aria-describedby={fieldErrors.url ? 'bookmark-url-error' : undefined}
            />
            {fieldErrors.url && <p id="bookmark-url-error" className="mt-1.5 text-xs text-red-700">{fieldErrors.url}</p>}
          </div>

          <div>
            <label htmlFor="bookmark-title" className="text-sm font-semibold text-ink">Title <span className="font-normal text-muted">(optional)</span></label>
            <input
              id="bookmark-title"
              type="text"
              maxLength={500}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Leave blank to use the page title"
              className={inputClass}
            />
            {fieldErrors.title && <p className="mt-1.5 text-xs text-red-700">{fieldErrors.title}</p>}
          </div>

          <div>
            <label htmlFor="bookmark-description" className="text-sm font-semibold text-ink">Description <span className="font-normal text-muted">(optional)</span></label>
            <textarea
              id="bookmark-description"
              rows="3"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a note, or leave blank to use the page description"
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label htmlFor="bookmark-collection" className="text-sm font-semibold text-ink">Collection</label>
            <select id="bookmark-collection" value={collectionId} onChange={(event) => setCollectionId(event.target.value)} className={inputClass}>
              <option value="">Inbox</option>
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>{collection.name}</option>
              ))}
            </select>
          </div>

          {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-sm text-red-800">{error}</p>}

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
            <button type="button" disabled={saving} onClick={onClose} className="rounded-xl px-5 py-3 text-sm font-semibold text-muted transition hover:bg-canvas disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={saving || !url.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3e5e48] disabled:cursor-not-allowed disabled:opacity-60">
              {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
              {saving ? 'Saving link…' : editing ? 'Save changes' : 'Save bookmark'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
