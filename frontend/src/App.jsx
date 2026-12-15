import { useState } from 'react';
import AppShell from './components/AppShell.jsx';
import BookmarkFilters from './components/BookmarkFilters.jsx';
import BookmarkFormDialog from './components/BookmarkFormDialog.jsx';
import BookmarkGrid from './components/BookmarkGrid.jsx';
import DeleteConfirmationDialog from './components/DeleteConfirmationDialog.jsx';
import { EmptyState, ErrorState, LoadingState } from './components/StateMessage.jsx';
import { useDashboard } from './hooks/useDashboard.js';

export default function App() {
  const dashboard = useDashboard();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [favoriteError, setFavoriteError] = useState('');

  const openCreate = (collectionId = null) => {
    setForm({ bookmark: null, collectionId });
    setMobileMenuOpen(false);
  };

  const openEdit = (bookmark) => setForm({ bookmark, collectionId: null });

  const closeForm = () => setForm(null);

  const saveBookmark = async (request) => {
    if (form?.bookmark) {
      await dashboard.editBookmark(form.bookmark.id, request);
    } else {
      await dashboard.addBookmark(request);
    }
    setForm(null);
  };

  const askToDelete = (bookmark) => {
    setPendingDelete(bookmark);
    setDeleteError('');
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await dashboard.removeBookmark(pendingDelete.id);
      setPendingDelete(null);
    } catch (error) {
      setDeleteError(error.message || 'Could not delete this bookmark.');
    } finally {
      setDeleting(false);
    }
  };

  const toggleFavorite = async (bookmark) => {
    setFavoriteError('');
    try {
      await dashboard.toggleFavorite(bookmark);
    } catch (error) {
      setFavoriteError(error.message || 'Could not update this favorite.');
    }
  };

  const canLoadMore = dashboard.pagination.page + 1 < dashboard.pagination.totalPages;
  const hasBookmarks = dashboard.pagination.totalElements > 0;

  return (
    <AppShell
      collections={dashboard.collections}
      selectedCollectionId={dashboard.collectionId}
      onSelectCollection={dashboard.setCollectionFilter}
      mobileMenuOpen={mobileMenuOpen}
      onAddToCollection={openCreate}
      onCloseMenu={() => setMobileMenuOpen(false)}
      onOpenMenu={() => setMobileMenuOpen(true)}
    >
      <section className="mb-5 flex flex-col justify-between gap-3 sm:mb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-muted">A thoughtful home for the things you want to come back to.</p>
          <p className="mt-2 text-xs text-muted">
            {dashboard.loading ? 'Finding your saved links…' : `${dashboard.pagination.totalElements} ${dashboard.pagination.totalElements === 1 ? 'bookmark' : 'bookmarks'} match your view`}
          </p>
        </div>
        {!dashboard.loading && hasBookmarks && (
          <span className="self-start rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-muted sm:self-auto">
            Newest first
          </span>
        )}
      </section>

      <BookmarkFilters
        collections={dashboard.collections}
        tags={dashboard.tags}
        searchText={dashboard.searchText}
        collectionId={dashboard.collectionId}
        favorite={dashboard.favorite}
        tagIds={dashboard.tagIds}
        activeFilterCount={dashboard.activeFilterCount}
        tagError={dashboard.tagError}
        onSearch={dashboard.setSearch}
        onCollectionChange={dashboard.setCollectionFilter}
        onFavoriteChange={dashboard.setFavoriteFilter}
        onToggleTag={dashboard.toggleTag}
        onClear={dashboard.clearFilters}
      />

      {favoriteError && (
        <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{favoriteError}</div>
      )}

      {dashboard.loading ? (
        <LoadingState />
      ) : dashboard.error ? (
        <ErrorState message={dashboard.error} onRetry={dashboard.refresh} />
      ) : dashboard.bookmarks.length === 0 && dashboard.activeFilterCount > 0 ? (
        <div className="rounded-3xl border border-dashed border-[#d9ded5] bg-white/70 px-6 py-12 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-2xl text-accent" aria-hidden="true">⌕</span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight text-ink">No bookmarks match these filters</h2>
          <p className="mt-2 text-sm text-muted">Try a different search or clear the active filters.</p>
          <button type="button" onClick={dashboard.clearFilters} className="mt-5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3e5e48]">Clear all filters</button>
        </div>
      ) : dashboard.bookmarks.length === 0 ? (
        <EmptyState onAdd={() => openCreate(null)} />
      ) : (
        <>
          <BookmarkGrid
            bookmarks={dashboard.bookmarks}
            collections={dashboard.collections}
            updatingFavorites={dashboard.updatingFavorites}
            onEdit={openEdit}
            onDelete={askToDelete}
            onToggleFavorite={toggleFavorite}
          />
          {dashboard.moreError && (
            <div role="alert" className="mt-6 flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center">
              <span>{dashboard.moreError}</span>
              <button type="button" onClick={dashboard.loadMore} className="font-semibold underline">Try again</button>
            </div>
          )}
          <div className="mt-9 flex flex-col items-center gap-3">
            <p className="text-xs text-muted">Showing {dashboard.bookmarks.length} of {dashboard.pagination.totalElements}</p>
            {canLoadMore && (
              <button type="button" disabled={dashboard.loadingMore} onClick={dashboard.loadMore} className="rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:border-[#ccd3c9] hover:bg-[#fbfcf9] disabled:opacity-60">
                {dashboard.loadingMore ? 'Loading more…' : 'Load more bookmarks'}
              </button>
            )}
          </div>
        </>
      )}

      {form && (
        <BookmarkFormDialog
          bookmark={form.bookmark}
          collections={dashboard.collections}
          defaultCollectionId={form.collectionId}
          onClose={closeForm}
          onSave={saveBookmark}
        />
      )}
      <DeleteConfirmationDialog
        bookmark={pendingDelete}
        busy={deleting}
        error={deleteError}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
}
