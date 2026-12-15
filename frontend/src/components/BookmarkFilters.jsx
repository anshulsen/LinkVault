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
  const selectedTagNames = tags
    .filter((tag) => tagIds.includes(tag.id))
    .map((tag) => tag.name);

  return (
    <section aria-label="Bookmark search and filters" className="mb-7 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
      <div className="grid gap-4 lg:grid-cols-[minmax(240px,1.6fr)_minmax(160px,1fr)_minmax(150px,.8fr)]">
        <label className="text-xs font-semibold text-muted">
          Search bookmarks
          <span className="relative mt-2 block">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted" aria-hidden="true">⌕</span>
            <input
              type="search"
              value={searchText}
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Search title, URL, or description"
              className="w-full rounded-xl border border-line bg-[#fbfcfa] py-3 pl-9 pr-3 text-sm font-normal text-ink outline-none transition placeholder:text-[#a5aaa1] focus:border-accent focus:ring-4 focus:ring-accent/10"
            />
          </span>
        </label>

        <label className="text-xs font-semibold text-muted">
          Collection
          <select
            value={collectionId}
            onChange={(event) => onCollectionChange(event.target.value)}
            className="mt-2 w-full rounded-xl border border-line bg-[#fbfcfa] px-3 py-3 text-sm font-normal text-ink outline-none focus:border-accent focus:ring-4 focus:ring-accent/10"
          >
            <option value="">All collections</option>
            <option value="inbox">Inbox</option>
            {collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.name}</option>)}
          </select>
        </label>

        <label className="text-xs font-semibold text-muted">
          Favorites
          <select
            value={favorite}
            onChange={(event) => onFavoriteChange(event.target.value)}
            className="mt-2 w-full rounded-xl border border-line bg-[#fbfcfa] px-3 py-3 text-sm font-normal text-ink outline-none focus:border-accent focus:ring-4 focus:ring-accent/10"
          >
            <option value="">All bookmarks</option>
            <option value="true">Favorites only</option>
            <option value="false">Not favorites</option>
          </select>
        </label>
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold text-muted">Filter by tags</p>
          {activeFilterCount > 0 && (
            <button type="button" onClick={onClear} className="rounded-lg px-2 py-1 text-xs font-semibold text-accent hover:bg-accent-soft">
              Clear all ({activeFilterCount})
            </button>
          )}
        </div>
        {tagError ? (
          <p role="status" className="mt-2 text-xs text-amber-800">{tagError}</p>
        ) : tags.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {tags.map((tag) => {
              const checked = tagIds.includes(tag.id);
              return (
                <label key={tag.id} className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${checked ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-line bg-[#fbfcfa] text-muted hover:border-[#ccd3c9]'}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleTag(tag.id)}
                    className="sr-only"
                  />
                  {tag.name}
                </label>
              );
            })}
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">No tags available.</p>
        )}

        {activeFilterCount > 0 && (
          <div aria-label="Active filters" className="mt-3 flex flex-wrap gap-2">
            {searchText.trim() && <span className="rounded-full bg-[#f1f3ef] px-2.5 py-1 text-[11px] text-muted">Search: “{searchText.trim()}”</span>}
            {collectionId && <span className="rounded-full bg-[#f1f3ef] px-2.5 py-1 text-[11px] text-muted">Collection: {collectionId === 'inbox' ? 'Inbox' : collections.find((item) => item.id === collectionId)?.name || 'Selected'}</span>}
            {favorite !== '' && <span className="rounded-full bg-[#f1f3ef] px-2.5 py-1 text-[11px] text-muted">{favorite === 'true' ? 'Favorites' : 'Not favorites'}</span>}
            {selectedTagNames.map((name) => <span key={name} className="rounded-full bg-[#f1f3ef] px-2.5 py-1 text-[11px] text-muted">Tag: {name}</span>)}
          </div>
        )}
      </div>
    </section>
  );
}
