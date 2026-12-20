import Icon from './Icon.jsx';

function ActiveFilter({ children, label, onRemove }) {
  return (
    <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted-strong">
      <span className="max-w-[220px] truncate">{children}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted transition-colors duration-motion-fast hover:bg-surface-soft hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/25"
      >
        <span aria-hidden="true">×</span>
      </button>
    </span>
  );
}

export default function BookmarkFilters({
  collections,
  tags,
  searchText,
  collectionId,
  favorite,
  tagIds,
  activeFilterCount,
  tagError,
  onSearch,
  onCollectionChange,
  onFavoriteChange,
  onToggleTag,
  onClear,
}) {
  const selectedTagNames = tags.filter((tag) => tagIds.includes(tag.id));
  const inputClass = 'mt-1.5 h-11 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink outline-none transition-colors duration-motion-fast placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-accent/10';

  return (
    <section aria-label="Bookmark search and filters" className="surface-card mb-6 p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(260px,1.5fr)_minmax(190px,1fr)_minmax(170px,.8fr)] xl:items-end">
        <label className="block min-w-0 text-xs font-semibold text-muted-strong">
          Search your library
          <span className="relative block">
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchText}
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Title, URL, or description"
              className={`${inputClass} pl-10 pr-3 font-normal`}
            />
          </span>
        </label>

        <label className="block min-w-0 text-xs font-semibold text-muted-strong">
          Collection
          <select value={collectionId} onChange={(event) => onCollectionChange(event.target.value)} className={inputClass}>
            <option value="">All collections</option>
            <option value="inbox">Inbox</option>
            {collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.name}</option>)}
          </select>
        </label>

        <label className="block min-w-0 text-xs font-semibold text-muted-strong">
          Favorites
          <select value={favorite} onChange={(event) => onFavoriteChange(event.target.value)} className={inputClass}>
            <option value="">All bookmarks</option>
            <option value="true">Favorites only</option>
            <option value="false">Not favorites</option>
          </select>
        </label>
      </div>

      <div className="mt-4 border-t border-line pt-3.5">
        <details className="group">
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 rounded-control text-sm font-semibold text-ink outline-none marker:hidden hover:text-accent focus-visible:ring-2 focus-visible:ring-accent/25 [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-2">
              <Icon name="filter" size={17} className="text-muted" />
              Tags
              {tagIds.length > 0 && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">{tagIds.length} selected</span>}
            </span>
            <span className="text-xs font-medium text-muted">{tagError ? 'Unavailable' : tags.length ? 'Show tags' : 'No tags yet'}</span>
          </summary>
          {tagError ? (
            <p role="status" className="mt-2 rounded-control bg-warm/10 px-3 py-2 text-xs text-muted-strong">{tagError}</p>
          ) : tags.length > 0 ? (
            <fieldset className="mt-2 flex flex-wrap gap-2 border-0 p-0" aria-label="Filter by tags">
              <legend className="sr-only">Filter by tags</legend>
              {tags.map((tag) => {
                const checked = tagIds.includes(tag.id);
                return (
                  <label key={tag.id} className="cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleTag(tag.id)}
                      className="peer sr-only"
                    />
                    <span className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors duration-motion-fast peer-focus-visible:ring-4 peer-focus-visible:ring-accent/20 ${checked ? 'border-accent/30 bg-accent-soft text-accent' : 'border-line bg-surface text-muted-strong hover:border-line-strong hover:bg-surface-soft'}`}>
                      <span className={`flex h-4 w-4 items-center justify-center rounded border ${checked ? 'border-accent bg-accent text-white' : 'border-line-strong bg-surface'}`}>
                        {checked && <Icon name="check" size={12} strokeWidth={2.5} />}
                      </span>
                      {tag.name}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          ) : <p className="mt-2 text-xs text-muted">Tags you add to bookmarks will appear here.</p>}
        </details>
      </div>

      {activeFilterCount > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
          <span className="section-label mr-1">Active</span>
          {searchText.trim() && <ActiveFilter label="search" onRemove={() => onSearch('')}>Search: {searchText.trim()}</ActiveFilter>}
          {collectionId && <ActiveFilter label="collection" onRemove={() => onCollectionChange('')}>Collection: {collectionId === 'inbox' ? 'Inbox' : collections.find((item) => item.id === collectionId)?.name || 'Selected'}</ActiveFilter>}
          {favorite !== '' && <ActiveFilter label="favorite" onRemove={() => onFavoriteChange('')}>{favorite === 'true' ? 'Favorites' : 'Not favorites'}</ActiveFilter>}
          {selectedTagNames.map((tag) => <ActiveFilter key={tag.id} label={`tag ${tag.name}`} onRemove={() => onToggleTag(tag.id)}>Tag: {tag.name}</ActiveFilter>)}
          <button type="button" onClick={onClear} className="button-quiet ml-auto min-h-9 px-2.5 text-xs text-accent hover:bg-accent-soft hover:text-accent">
            Clear all
          </button>
        </div>
      )}
    </section>
  );
}
