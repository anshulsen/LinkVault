import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { useDialogFocus } from '../hooks/useDialogFocus.js';

function BrandMark() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-control bg-accent text-white shadow-sm">
      <Icon name="bookmark" size={19} strokeWidth={1.9} />
    </div>
  );
}

function CollectionActions({ collection, onRename, onDelete, onClose }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = `collection-actions-${collection.id}`;

  useEffect(() => {
    if (!open) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const runAction = (callback) => {
    setOpen(false);
    callback(collection);
    onClose?.();
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={`Actions for ${collection.name}`}
        aria-expanded={open}
        aria-controls={menuId}
        className="icon-button h-11 w-11 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
      >
        <Icon name="more" size={18} />
      </button>
      {open && (
        <div id={menuId} role="group" aria-label={`${collection.name} collection actions`} className="absolute right-0 top-full z-20 mt-1 w-40 rounded-control border border-line bg-surface p-1.5 shadow-card-hover">
          <button type="button" onClick={() => runAction(onRename)} className="button-quiet min-h-10 w-full justify-start px-2.5 text-left text-sm">
            Rename
          </button>
          <button type="button" onClick={() => runAction(onDelete)} className="button-quiet min-h-10 w-full justify-start px-2.5 text-left text-sm text-danger hover:bg-danger-soft hover:text-danger">
            Delete
          </button>
        </div>
      )}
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
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  collectionsLoading,
  collectionError,
  onRetryCollections,
  onClose,
}) {
  const select = (callback, value) => {
    callback(value);
    onClose?.();
  };
  const navBase = 'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-sm transition-colors duration-motion-fast ease-standard';
  const navSelected = 'bg-accent-soft font-semibold text-accent';
  const navIdle = 'text-muted-strong hover:bg-surface hover:text-ink';

  const collectionItem = (id, name, icon, selected, collection = null) => (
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
          onAddToCollection(id === 'inbox' ? null : id);
          onClose?.();
        }}
        className="icon-button h-11 w-11 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        aria-label={`Add a bookmark to ${name}`}
        title={`Add a bookmark to ${name}`}
      >
        <Icon name="plus" size={16} />
      </button>
      {collection && (
        <CollectionActions
          collection={collection}
          onRename={onRenameCollection}
          onDelete={onDeleteCollection}
          onClose={onClose}
        />
      )}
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
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-surface-soft px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted" aria-label={`${collections.length} collections`}>
              {collections.length}
            </span>
            <button type="button" onClick={() => { onCreateCollection(); onClose?.(); }} className="icon-button h-9 w-9" aria-label="Create collection" title="Create collection">
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-4">
          {collectionItem('inbox', 'Inbox', 'inbox', selectedCollectionId === 'inbox')}
          {collections.map((collection) => collectionItem(
            collection.id,
            collection.name,
            'folder',
            selectedCollectionId === collection.id,
            collection,
          ))}
          {collectionsLoading && <p role="status" className="px-3 py-3 text-xs text-muted">Loading collections…</p>}
          {collectionError && (
            <div role="alert" className="mx-2 rounded-control border border-danger/20 bg-danger-soft p-3 text-xs text-danger">
              <p>{collectionError}</p>
              <button type="button" onClick={onRetryCollections} className="mt-2 font-semibold underline underline-offset-2">Try again</button>
            </div>
          )}
          {!collectionsLoading && !collectionError && collections.length === 0 && (
            <div className="mx-2 rounded-control border border-dashed border-line bg-surface/70 p-3">
              <p className="text-xs font-semibold text-ink">No collections yet</p>
              <p className="mt-1 text-xs leading-5 text-muted">Give related bookmarks a place of their own. Start with a collection that fits what you love.</p>
              <button type="button" onClick={onCreateCollection} className="button-quiet mt-2 min-h-9 w-full justify-center border border-line bg-surface px-2 text-xs font-semibold text-accent hover:bg-accent-soft hover:text-accent">
                Create your first collection
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-card border border-line bg-surface-soft p-4">
        <p className="text-sm font-semibold text-ink">Keep what matters close</p>
        <p className="mt-1.5 text-xs leading-5 text-muted">Save a useful link now. Organize it whenever you like.</p>
      </div>
      <a className="mt-3 flex min-h-10 items-center gap-2 rounded-control px-3 text-sm font-medium text-muted-strong transition-colors hover:bg-surface hover:text-accent" href="/?page=extension">
        <Icon name="external" size={16} />
        Get the Chrome extension
      </a>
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
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  collectionsLoading,
  collectionError,
  onRetryCollections,
  onClose,
  desktopWidth = 264,
  minDesktopWidth = 220,
  maxDesktopWidth = 380,
  resizingDesktop = false,
  onResizeStart,
  onResizeKeyDown,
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
    onCreateCollection,
    onRenameCollection,
    onDeleteCollection,
    collectionsLoading,
    collectionError,
    onRetryCollections,
  };

  return (
    <>
      <aside
        id="desktop-navigation-sidebar"
        style={{ width: `${desktopWidth}px`, flexBasis: `${desktopWidth}px` }}
        className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-canvas px-5 py-6 md:flex"
      >
        <SidebarContents {...contentProps} />
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuemin={minDesktopWidth}
          aria-valuemax={maxDesktopWidth}
          aria-valuenow={desktopWidth}
          aria-controls="desktop-navigation-sidebar"
          tabIndex={0}
          onPointerDown={onResizeStart}
          onKeyDown={onResizeKeyDown}
          className={`group/resize absolute -right-1.5 top-0 z-40 flex h-full w-3 touch-none cursor-col-resize items-center justify-center outline-none transition-colors duration-motion-fast hover:bg-accent/5 focus-visible:bg-accent/5 ${resizingDesktop ? 'bg-accent/5' : ''}`}
        >
          <span className="h-10 w-[3px] rounded-full bg-line-strong transition-colors duration-motion-fast group-hover/resize:bg-accent group-focus-visible/resize:bg-accent" />
        </div>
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
