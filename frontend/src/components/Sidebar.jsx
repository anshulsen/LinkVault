import { useRef } from 'react';
import Icon from './Icon.jsx';
import { useDialogFocus } from '../hooks/useDialogFocus.js';

function BrandMark() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-control bg-accent text-white shadow-sm">
      <Icon name="bookmark" size={19} strokeWidth={1.9} />
    </div>
  );
}

function SidebarContents({
  collections,
  selectedCollectionId,
  favoritesSelected,
  onSelectAll,
  onSelectFavorites,
  onSelectCollection,
  onAddToCollection,
  onClose,
}) {
  const select = (callback, value) => {
    callback(value);
    onClose?.();
  };
  const navBase = 'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-sm transition-colors duration-motion-fast ease-standard';
  const navSelected = 'bg-accent-soft font-semibold text-accent';
  const navIdle = 'text-muted-strong hover:bg-surface hover:text-ink';

  const collectionItem = (id, name, icon, selected) => (
    <div key={id || 'inbox'} className="group flex items-center gap-1">
      <button
        type="button"
        onClick={() => select(onSelectCollection, id)}
        aria-current={selected ? 'page' : undefined}
        title={name}
        className={`${navBase} min-w-0 flex-1 ${selected ? navSelected : navIdle}`}
      >
        <Icon name={icon} size={17} className="shrink-0 opacity-85" />
        <span className="min-w-0 flex-1 truncate">{name}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          onAddToCollection(id);
          onClose?.();
        }}
        className="icon-button h-11 w-11 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        aria-label={`Add a bookmark to ${name}`}
        title={`Add a bookmark to ${name}`}
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  );

  return (
    <>
      <div className="flex items-center gap-3 px-1 py-2">
        <BrandMark />
        <div>
          <p className="text-[16px] font-semibold tracking-[-0.025em] text-ink">LinkVault</p>
          <p className="mt-0.5 text-xs text-muted">A home for good finds</p>
        </div>
      </div>

      <nav aria-label="Primary navigation" className="mt-9">
        <p className="section-label px-3 pb-2">Library</p>
        <button
          type="button"
          onClick={() => select(onSelectAll)}
          aria-current={!selectedCollectionId && !favoritesSelected ? 'page' : undefined}
          className={`${navBase} ${!selectedCollectionId && !favoritesSelected ? navSelected : navIdle}`}
        >
          <Icon name="library" size={17} />
          <span>All bookmarks</span>
        </button>
        <button
          type="button"
          onClick={() => select(onSelectFavorites)}
          aria-current={favoritesSelected ? 'page' : undefined}
          className={`${navBase} mt-1 ${favoritesSelected ? navSelected : navIdle}`}
        >
          <Icon name="star" size={17} filled={favoritesSelected} />
          <span>Favorites</span>
        </button>
      </nav>

      <div className="mt-8 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-3 pb-2">
          <p className="section-label">Collections</p>
          <span className="rounded-full bg-surface-soft px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted" aria-label={`${collections.length} collections`}>
            {collections.length}
          </span>
        </div>
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-4">
          {collectionItem('inbox', 'Inbox', 'inbox', selectedCollectionId === 'inbox')}
          {collections.map((collection) => collectionItem(
            collection.id,
            collection.name,
            'folder',
            selectedCollectionId === collection.id,
          ))}
          {collections.length === 0 && (
            <p className="px-3 py-3 text-xs leading-5 text-muted">No collections yet. Save links to Inbox for now.</p>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-card border border-line bg-surface-soft p-4">
        <p className="text-sm font-semibold text-ink">Keep what matters close</p>
        <p className="mt-1.5 text-xs leading-5 text-muted">Save a useful link now. Organize it whenever you like.</p>
      </div>
    </>
  );
}

export default function Sidebar({
  collections,
  selectedCollectionId,
  favoritesSelected,
  mobileOpen,
  onSelectAll,
  onSelectFavorites,
  onSelectCollection,
  onAddToCollection,
  onClose,
}) {
  const mobileDialogRef = useRef(null);
  useDialogFocus(mobileDialogRef, mobileOpen, onClose);
  const contentProps = {
    collections,
    selectedCollectionId,
    favoritesSelected,
    onSelectAll,
    onSelectFavorites,
    onSelectCollection,
    onAddToCollection,
  };

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-[256px] shrink-0 flex-col border-r border-line bg-canvas px-5 py-6 md:flex">
        <SidebarContents {...contentProps} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]" onClick={onClose} aria-label="Close navigation" tabIndex={-1} />
          <aside
            ref={mobileDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-navigation-title"
            tabIndex={-1}
            className="relative flex h-full w-[min(86vw,340px)] flex-col border-r border-line bg-canvas px-5 py-6 shadow-dialog"
          >
            <h2 id="mobile-navigation-title" className="sr-only">LinkVault navigation</h2>
            <button type="button" onClick={onClose} className="icon-button absolute right-4 top-5" aria-label="Close navigation" data-dialog-initial>
              <Icon name="close" size={18} />
            </button>
            <SidebarContents {...contentProps} onClose={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
