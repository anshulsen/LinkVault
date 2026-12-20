import { useRef, useState } from 'react';
import { useDialogFocus } from '../hooks/useDialogFocus.js';

const MAX_NAME_LENGTH = 120;

export default function CollectionDialog({ collection, onClose, onSave }) {
  const [name, setName] = useState(collection?.name || '');
  const [description, setDescription] = useState(collection?.description || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [nameError, setNameError] = useState('');
  const dialogRef = useRef(null);
  const editing = Boolean(collection);

  useDialogFocus(dialogRef, true, () => {
    if (!saving) onClose();
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    const normalizedName = name.trim();
    const nameLength = Array.from(normalizedName).length;
    setError('');
    setNameError('');

    if (!normalizedName) {
      setNameError('Enter a collection name.');
      return;
    }
    if (nameLength > MAX_NAME_LENGTH) {
      setNameError(`Collection names must be ${MAX_NAME_LENGTH} characters or fewer.`);
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: normalizedName,
        description: description.trim() || null,
      });
    } catch (saveError) {
      setError(saveError.message || 'Could not save this collection.');
      setNameError(saveError.errors?.name || '');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto overscroll-contain bg-ink/40 p-3 sm:items-center sm:p-6"
      onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="collection-dialog-title"
        tabIndex={-1}
        className="dialog-surface dialog-form-surface my-0 w-full max-w-lg p-4 sm:my-auto sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="section-label">Your library</p>
            <h2 id="collection-dialog-title" className="mt-2 text-xl font-semibold tracking-tight text-ink">
              {editing ? 'Rename collection' : 'Create collection'}
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              {editing ? 'Give this collection a clear, memorable name.' : 'Create a place to keep related bookmarks together.'}
            </p>
          </div>
          <button type="button" disabled={saving} onClick={onClose} className="icon-button -mr-2 -mt-2" aria-label="Close dialog">
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 sm:mt-6">
          <div>
            <label htmlFor="collection-name" className="text-sm font-semibold text-ink">Name</label>
            <input
              id="collection-name"
              type="text"
              required
              autoFocus
              data-dialog-initial
              maxLength={240}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError('');
              }}
              placeholder="e.g. Reading list"
              className="form-control mt-2"
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? 'collection-name-error' : 'collection-name-hint'}
            />
            {nameError ? (
              <p id="collection-name-error" className="mt-1.5 text-xs text-danger">{nameError}</p>
            ) : (
              <p id="collection-name-hint" className="mt-1.5 text-xs text-muted">{Array.from(name).length}/{MAX_NAME_LENGTH} characters</p>
            )}
          </div>

          <div>
            <label htmlFor="collection-description" className="text-sm font-semibold text-ink">
              Description <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="collection-description"
              rows="3"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a short description (optional)"
              className="form-control mt-2"
            />
          </div>

          {error && <p role="alert" className="rounded-control border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger">{error}</p>}

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <button type="button" disabled={saving} onClick={onClose} className="button-secondary w-full sm:w-auto">Cancel</button>
            <button type="submit" disabled={saving} className="button-primary w-full sm:w-auto">
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create collection'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
