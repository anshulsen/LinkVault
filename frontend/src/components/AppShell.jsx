import Sidebar from './Sidebar.jsx';

export default function AppShell({
  collections,
  selectedCollectionId,
  onSelectCollection,
  mobileMenuOpen,
  onAddToCollection,
  onCloseMenu,
  onOpenMenu,
  children,
}) {
  return (
    <div className="min-h-screen bg-canvas text-ink md:flex">
      <Sidebar
        collections={collections}
        selectedCollectionId={selectedCollectionId}
        onSelectCollection={onSelectCollection}
        mobileOpen={mobileMenuOpen}
        onAddToCollection={onAddToCollection}
        onClose={onCloseMenu}
      />
      <div className="min-h-screen min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/90 backdrop-blur-xl">
          <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={onOpenMenu} className="rounded-xl border border-line bg-white p-2.5 text-muted hover:text-ink md:hidden" aria-label="Open navigation">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
              <div>
                <p className="text-xs font-medium text-muted">Your personal library</p>
                <h1 className="truncate text-lg font-semibold tracking-tight text-ink sm:text-xl">All bookmarks</h1>
              </div>
            </div>
            <button type="button" onClick={onAddToCollection} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-accent px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3e5e48] sm:px-4">
              <span className="text-lg leading-none" aria-hidden="true">+</span>
              <span className="hidden sm:inline">Add bookmark</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 pb-12 pt-7 sm:px-7 sm:pt-9 lg:px-10 lg:pt-11">
          {children}
        </main>
      </div>
    </div>
  );
}
