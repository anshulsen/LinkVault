import { useEffect, useRef, useState } from 'react';
import AccountMenu from './AccountMenu.jsx';
import Icon from './Icon.jsx';
import Sidebar from './Sidebar.jsx';
import SiteFooter from './SiteFooter.jsx';

const DEFAULT_SIDEBAR_WIDTH = 264;
const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 380;
const SIDEBAR_WIDTH_STORAGE_KEY = 'linkvault.sidebar.width';

function clampSidebarWidth(width) {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)));
}

function getInitialSidebarWidth() {
  if (typeof window === 'undefined') return DEFAULT_SIDEBAR_WIDTH;
  try {
    const savedWidth = window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY);
    if (savedWidth === null || savedWidth.trim() === '') return DEFAULT_SIDEBAR_WIDTH;
    const parsedWidth = Number(savedWidth);
    return Number.isFinite(parsedWidth) ? clampSidebarWidth(parsedWidth) : DEFAULT_SIDEBAR_WIDTH;
  } catch {
    return DEFAULT_SIDEBAR_WIDTH;
  }
}

export default function AppShell({
  collections,
  selectedCollectionId,
  favoritesSelected,
  onSelectAll,
  onSelectFavorites,
  onSelectCollection,
  mobileMenuOpen,
  onAddToCollection,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  collectionsLoading,
  collectionError,
  onRetryCollections,
  onCloseMenu,
  onOpenMenu,
  pageTitle,
  children,
}) {
  const [sidebarWidth, setSidebarWidth] = useState(getInitialSidebarWidth);
  const [resizingSidebar, setResizingSidebar] = useState(false);
  const resizeStart = useRef(null);
  const previousBodyStyles = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(sidebarWidth));
    } catch {
      // The layout remains usable when storage is unavailable.
    }
  }, [sidebarWidth]);

  useEffect(() => {
    if (!resizingSidebar) return undefined;

    const handlePointerMove = (event) => {
      if (!resizeStart.current || !Number.isFinite(event.clientX)) return;
      setSidebarWidth(clampSidebarWidth(
        resizeStart.current.width + event.clientX - resizeStart.current.clientX,
      ));
    };
    const stopResizing = () => setResizingSidebar(false);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopResizing);
    window.addEventListener('pointercancel', stopResizing);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopResizing);
      window.removeEventListener('pointercancel', stopResizing);
      if (previousBodyStyles.current) {
        document.body.style.userSelect = previousBodyStyles.current.userSelect;
        document.body.style.cursor = previousBodyStyles.current.cursor;
        previousBodyStyles.current = null;
      }
      resizeStart.current = null;
    };
  }, [resizingSidebar]);

  const startSidebarResize = (event) => {
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    resizeStart.current = { clientX: event.clientX, width: sidebarWidth };
    previousBodyStyles.current = {
      userSelect: document.body.style.userSelect,
      cursor: document.body.style.cursor,
    };
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    setResizingSidebar(true);
  };

  const resizeWithKeyboard = (event) => {
    const increment = event.shiftKey ? 32 : 8;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSidebarWidth((width) => clampSidebarWidth(width - increment));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSidebarWidth((width) => clampSidebarWidth(width + increment));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setSidebarWidth(MIN_SIDEBAR_WIDTH);
    } else if (event.key === 'End') {
      event.preventDefault();
      setSidebarWidth(MAX_SIDEBAR_WIDTH);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink md:flex">
      <Sidebar
        collections={collections}
        selectedCollectionId={selectedCollectionId}
        favoritesSelected={favoritesSelected}
        onSelectAll={onSelectAll}
        onSelectFavorites={onSelectFavorites}
        onSelectCollection={onSelectCollection}
        mobileOpen={mobileMenuOpen}
        onAddToCollection={onAddToCollection}
        onCreateCollection={onCreateCollection}
        onRenameCollection={onRenameCollection}
        onDeleteCollection={onDeleteCollection}
        collectionsLoading={collectionsLoading}
        collectionError={collectionError}
        onRetryCollections={onRetryCollections}
        onClose={onCloseMenu}
        desktopWidth={sidebarWidth}
        minDesktopWidth={MIN_SIDEBAR_WIDTH}
        maxDesktopWidth={MAX_SIDEBAR_WIDTH}
        resizingDesktop={resizingSidebar}
        onResizeStart={startSidebarResize}
        onResizeKeyDown={resizeWithKeyboard}
      />
      <div className="min-h-screen min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/90 backdrop-blur-xl">
          <div className="mx-auto flex min-h-[72px] max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-7 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={onOpenMenu} className="icon-button border border-line bg-surface md:hidden" aria-label="Open navigation">
                <Icon name="menu" size={19} />
              </button>
              <div className="min-w-0">
                <p className="section-label hidden sm:block">Your personal library</p>
                <h1 tabIndex="-1" data-dialog-fallback className="truncate text-xl font-semibold tracking-[-0.035em] text-ink sm:mt-0.5 sm:text-[25px]">
                  {pageTitle}
                </h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <AccountMenu />
              <button type="button" onClick={() => onAddToCollection(null)} className="button-primary px-3 sm:px-4">
                <Icon name="plus" size={18} strokeWidth={2} />
                <span className="hidden sm:inline">Add bookmark</span>
                <span className="sm:hidden">Add</span>
              </button>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-12 pt-6 sm:px-7 sm:pt-8 lg:px-10 lg:pt-9">
          {children}
        </main>
        <SiteFooter className="mx-auto mb-6 w-full max-w-[1400px] px-4 sm:px-7 lg:px-10" />
      </div>
    </div>
  );
}
