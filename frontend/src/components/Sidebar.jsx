function BrandMark() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent text-white shadow-sm">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <path d="M9.5 14.5 14.5 9.5M7.25 16.75l-1 1a3.54 3.54 0 0 1-5-5l4-4a3.54 3.54 0 0 1 5 0M16.75 7.25l1-1a3.54 3.54 0 0 1 5 5l-4 4a3.54 3.54 0 0 1-5 0" transform="translate(2 2) scale(.83)" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function SidebarContents({ collections, selectedCollectionId, onSelectCollection, onAddToCollection, onClose }) {
  const selectCollection = (collectionId) => {
    onSelectCollection(collectionId);
    onClose?.();
  };
  const quickAdd = (collectionId) => {
    onAddToCollection(collectionId);
    onClose?.();
  };

  const selectedClass = 'bg-accent-soft font-semibold text-accent';
  const idleClass = 'text-muted hover:bg-white hover:text-ink';

  return (
    <>
      <div className="flex items-center gap-3 px-1 py-2">
        <BrandMark />
        <div>
          <p className="text-lg font-semibold tracking-tight text-ink">LinkVault</p>
          <p className="text-xs text-muted">Your corner of the internet</p>
        </div>
      </div>

      <div className="mt-10">
        <p className="section-label px-3">Library</p>
        <button
          type="button"
          onClick={() => selectCollection('')}
          aria-current={selectedCollectionId === '' ? 'page' : undefined}
          className={`mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${selectedCollectionId === '' ? selectedClass : idleClass}`}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/80" aria-hidden="true">✳</span>
          <span>All bookmarks</span>
        </button>
      </div>

      <div className="mt-9 min-h-0 flex-1">
        <div className="flex items-center justify-between px-3">
          <p className="section-label">Collections</p>
          <span className="text-xs tabular-nums text-muted">{collections.length}</span>
        </div>
        <p className="px-3 pt-2 text-xs leading-5 text-muted">Select a collection to filter your library.</p>
        <div className="mt-3 space-y-1 overflow-y-auto pb-4">
          <div className="group flex items-center gap-1">
            <button
              type="button"
              onClick={() => selectCollection('inbox')}
              aria-current={selectedCollectionId === 'inbox' ? 'page' : undefined}
              className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${selectedCollectionId === 'inbox' ? selectedClass : idleClass}`}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#a6aba3]" />
              <span className="min-w-0 flex-1 truncate">Inbox</span>
            </button>
            <button type="button" onClick={() => quickAdd(null)} className="rounded-lg px-2 py-2 text-xs text-muted opacity-100 transition hover:bg-white hover:text-accent sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" aria-label="Add a bookmark to Inbox">Add</button>
          </div>
          {collections.map((collection) => (
            <div key={collection.id} className="group flex items-center gap-1">
              <button
                type="button"
                onClick={() => selectCollection(collection.id)}
                aria-current={selectedCollectionId === collection.id ? 'page' : undefined}
                title={collection.name}
                className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${selectedCollectionId === collection.id ? selectedClass : idleClass}`}
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#c6a876]" />
                <span className="min-w-0 flex-1 truncate">{collection.name}</span>
              </button>
              <button type="button" onClick={() => quickAdd(collection.id)} className="rounded-lg px-2 py-2 text-xs text-muted opacity-100 transition hover:bg-white hover:text-accent sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" aria-label={`Add a bookmark to ${collection.name}`}>Add</button>
            </div>
          ))}
          {collections.length === 0 && (
            <p className="px-3 py-2 text-xs text-muted">No collections yet. Save links to Inbox for now.</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white/70 p-4">
        <p className="text-sm font-medium text-ink">A little more organized</p>
        <p className="mt-1 text-xs leading-5 text-muted">Save a link now; decide where it belongs whenever you like.</p>
      </div>
    </>
  );
}

export default function Sidebar({ collections, selectedCollectionId, mobileOpen, onSelectCollection, onAddToCollection, onClose }) {
  const contentProps = { collections, selectedCollectionId, onSelectCollection, onAddToCollection };
  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col border-r border-line bg-[#f5f6f2] px-5 py-6 md:flex">
        <SidebarContents {...contentProps} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button className="absolute inset-0 bg-ink/35" onClick={onClose} aria-label="Close navigation" />
          <aside className="relative flex h-full w-[min(84vw,320px)] flex-col bg-[#f5f6f2] px-5 py-6 shadow-2xl">
            <button type="button" onClick={onClose} className="absolute right-4 top-5 rounded-lg p-2 text-muted hover:bg-white" aria-label="Close menu">
              <span aria-hidden="true">✕</span>
            </button>
            <SidebarContents {...contentProps} onClose={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
