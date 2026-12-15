export function LoadingState() {
  return (
    <div aria-label="Loading bookmarks" aria-busy="true" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((item) => (
        <div key={item} className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="aspect-[16/9] animate-pulse bg-[#edf0ea]" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-1/3 animate-pulse rounded bg-[#edf0ea]" />
            <div className="h-5 w-4/5 animate-pulse rounded bg-[#edf0ea]" />
            <div className="h-4 w-full animate-pulse rounded bg-[#edf0ea]" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-[#edf0ea]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-red-900">We couldn’t load your library</p>
          <p className="mt-1 text-sm text-red-800">{message}</p>
        </div>
        <button type="button" onClick={onRetry} className="rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-900 hover:bg-red-100">
          Try again
        </button>
      </div>
    </div>
  );
}

export function EmptyState({ onAdd }) {
  return (
    <div className="rounded-3xl border border-dashed border-[#d9ded5] bg-white/70 px-6 py-14 text-center sm:py-20">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-3xl text-accent" aria-hidden="true">↗</span>
      <h2 className="mt-5 text-xl font-semibold tracking-tight text-ink">A fresh page for good finds</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">Save a link and LinkVault will bring its title, description, and preview together for you.</p>
      <button type="button" onClick={onAdd} className="mt-6 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3e5e48]">
        Add your first bookmark
      </button>
    </div>
  );
}
