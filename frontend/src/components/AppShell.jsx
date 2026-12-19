import Icon from './Icon.jsx';
import Sidebar from './Sidebar.jsx';

export default function AppShell({
  collections,
  selectedCollectionId,
  favoritesSelected,
  onSelectAll,
  onSelectFavorites,
  onSelectCollection,
  mobileMenuOpen,
  onAddToCollection,
  onCloseMenu,
  onOpenMenu,
  pageTitle,
  children,
}) {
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
        onClose={onCloseMenu}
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
            <button type="button" onClick={onAddToCollection} className="button-primary shrink-0 px-3 sm:px-4">
              <Icon name="plus" size={18} strokeWidth={2} />
              <span className="hidden sm:inline">Add bookmark</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-12 pt-6 sm:px-7 sm:pt-8 lg:px-10 lg:pt-9">
          {children}
        </main>
      </div>
    </div>
  );
}
