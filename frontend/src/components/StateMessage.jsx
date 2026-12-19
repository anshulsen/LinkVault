import Icon from './Icon.jsx';

export function LoadingState() {
  return (
    <div aria-label="Loading bookmarks" aria-busy="true" role="status">
      <span className="sr-only">Loading bookmarks</span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 lg:gap-5">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="overflow-hidden rounded-card border border-line bg-surface">
            <div className="aspect-[16/10] animate-pulse bg-surface-soft" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-1/3 animate-pulse rounded-full bg-line" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-line" />
              <div className="h-4 w-full animate-pulse rounded bg-surface-soft" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface-soft" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <section role="alert" className="rounded-card border border-danger/20 bg-danger-soft p-5 sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-surface text-danger" aria-hidden="true">!</span>
          <div>
            <h2 className="font-semibold text-ink">We couldn’t load your library</h2>
            <p className="mt-1 text-sm leading-5 text-muted-strong">{message}</p>
          </div>
        </div>
        <button type="button" onClick={onRetry} className="button-secondary shrink-0">Try again</button>
      </div>
    </section>
  );
}

export function EmptyState({ onAdd }) {
  return (
    <section className="rounded-card border border-dashed border-line-strong bg-surface/70 px-5 py-12 text-center sm:px-8 sm:py-16">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-card bg-accent-soft text-accent" aria-hidden="true">
        <Icon name="bookmark" size={24} />
      </span>
      <p className="section-label mt-5">Your library starts here</p>
      <h2 className="mt-2 text-xl font-semibold tracking-[-0.025em] text-ink sm:text-2xl">A fresh page for good finds</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">Save a link and LinkVault will bring its title, description, and preview together for you.</p>
      <button type="button" onClick={onAdd} className="button-primary mt-6">
        <Icon name="plus" size={17} strokeWidth={2} />
        Add your first bookmark
      </button>
    </section>
  );
}

export function NoResultsState({ onClear }) {
  return (
    <section className="rounded-card border border-dashed border-line-strong bg-surface/70 px-5 py-12 text-center sm:px-8 sm:py-16">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-card bg-surface-soft text-muted" aria-hidden="true">
        <Icon name="search" size={22} />
      </span>
      <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-ink">No bookmarks match these filters</h2>
      <p className="mt-2 text-sm leading-5 text-muted">Try another search or clear the filters to see more of your library.</p>
      <button type="button" onClick={onClear} className="button-secondary mt-5">Clear all filters</button>
    </section>
  );
}
