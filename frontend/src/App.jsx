import { SignIn, SignUp, useAuth } from '@clerk/react';
import { useEffect, useLayoutEffect, useState } from 'react';
import { setAuthTokenProvider } from './api/client.js';
import AppShell from './components/AppShell.jsx';
import BookmarkFilters from './components/BookmarkFilters.jsx';
import BookmarkFormDialog from './components/BookmarkFormDialog.jsx';
import BookmarkGrid from './components/BookmarkGrid.jsx';
import CollectionDialog from './components/CollectionDialog.jsx';
import DeleteCollectionDialog from './components/DeleteCollectionDialog.jsx';
import DeleteConfirmationDialog from './components/DeleteConfirmationDialog.jsx';
import { EmptyState, ErrorState, LoadingState, NoResultsState } from './components/StateMessage.jsx';
import { useDashboard } from './hooks/useDashboard.js';

function getAuthViewFromLocation() {
  return new URLSearchParams(window.location.search).get('auth') === 'sign-up'
    ? 'sign-up'
    : 'sign-in';
}

export default function App() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [authView, setAuthView] = useState(getAuthViewFromLocation);

  useEffect(() => {
    const syncAuthView = () => setAuthView(getAuthViewFromLocation());
    window.addEventListener('popstate', syncAuthView);
    return () => window.removeEventListener('popstate', syncAuthView);
  }, []);

  useLayoutEffect(() => {
    setAuthTokenProvider(isSignedIn ? getToken : null);
    return () => setAuthTokenProvider(null);
  }, [getToken, isSignedIn]);

  if (!isLoaded) {
    return <main className="px-6 py-20 text-center text-muted" role="status">Loading your account…</main>;
  }

  if (!isSignedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-ink">
        <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <p className="section-label">YOUR PERSONAL LIBRARY</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.035em]">Welcome to LinkVault</h1>
          <p className="mb-6 mt-2 text-sm leading-6 text-muted">Sign in to access your saved links, or create an account to get started.</p>
          {authView === 'sign-in' ? <SignIn routing="hash" /> : <SignUp routing="hash" />}
          <p className="mt-5 text-center text-sm text-muted">
            {authView === 'sign-in' ? 'New to LinkVault?' : 'Already have an account?'}{' '}
            <button
              className="font-semibold text-ink underline underline-offset-4"
              onClick={() => {
                const nextView = authView === 'sign-in' ? 'sign-up' : 'sign-in';
                const url = new URL(window.location.href);
                url.searchParams.set('auth', nextView);
                window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
                setAuthView(nextView);
              }}
              type="button"
            >
              {authView === 'sign-in' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </section>
      </main>
    );
  }

  return <Dashboard />;
}

function Dashboard() {
  const dashboard = useDashboard();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [favoriteError, setFavoriteError] = useState('');
  const [collectionDialog, setCollectionDialog] = useState(null);
  const [pendingCollectionDelete, setPendingCollectionDelete] = useState(null);
  const [deletingCollection, setDeletingCollection] = useState(false);
  const [collectionDeleteError, setCollectionDeleteError] = useState('');

  const openCreate = (collectionId = null) => {
    setForm({ bookmark: null, collectionId });
    setMobileMenuOpen(false);
  };

  const openEdit = (bookmark) => setForm({ bookmark, collectionId: null });
  const closeForm = () => setForm(null);
  const openCreateCollection = () => setCollectionDialog({ collection: null });
  const openRenameCollection = (collection) => setCollectionDialog({ collection });
  const closeCollectionDialog = () => setCollectionDialog(null);

  const saveCollection = async (request) => {
    if (collectionDialog?.collection) {
      await dashboard.editCollection(collectionDialog.collection.id, request);
    } else {
      await dashboard.addCollection(request);
    }
    setCollectionDialog(null);
  };

  const askToDeleteCollection = (collection) => {
    setPendingCollectionDelete(collection);
    setCollectionDeleteError('');
  };

  const confirmDeleteCollection = async () => {
    if (!pendingCollectionDelete) return;
    setDeletingCollection(true);
    setCollectionDeleteError('');
    try {
      await dashboard.removeCollection(pendingCollectionDelete.id);
      setPendingCollectionDelete(null);
    } catch (error) {
      setCollectionDeleteError(error.message || 'Could not delete this collection.');
    } finally {
      setDeletingCollection(false);
    }
  };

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

  const showAllBookmarks = () => {
    dashboard.setCollectionFilter('');
    dashboard.setFavoriteFilter('');
  };

  const showFavorites = () => {
    dashboard.setCollectionFilter('');
    dashboard.setFavoriteFilter('true');
  };

  const selectedCollection = dashboard.collections.find((item) => item.id === dashboard.collectionId);
  const pageTitle = dashboard.collectionId === 'inbox'
    ? 'Inbox'
    : selectedCollection?.name
      || (dashboard.favorite === 'true'
        ? 'Favorites'
        : dashboard.favorite === 'false'
          ? 'Not favorites'
          : dashboard.searchText.trim()
            ? 'Search results'
            : 'All bookmarks');
  const favoritesSelected = dashboard.favorite === 'true' && !dashboard.collectionId;
  const canLoadMore = dashboard.pagination.page + 1 < dashboard.pagination.totalPages;
  const hasBookmarks = dashboard.pagination.totalElements > 0;

  return (
    <AppShell
      collections={dashboard.collections}
      selectedCollectionId={dashboard.collectionId}
      favoritesSelected={favoritesSelected}
      onSelectAll={showAllBookmarks}
      onSelectFavorites={showFavorites}
      onSelectCollection={dashboard.setCollectionFilter}
      mobileMenuOpen={mobileMenuOpen}
      onAddToCollection={openCreate}
      onCreateCollection={openCreateCollection}
      onRenameCollection={openRenameCollection}
      onDeleteCollection={askToDeleteCollection}
      collectionsLoading={dashboard.collectionsLoading}
      collectionError={dashboard.collectionError}
      onRetryCollections={dashboard.refreshCollections}
      onCloseMenu={() => setMobileMenuOpen(false)}
      onOpenMenu={() => setMobileMenuOpen(true)}
      pageTitle={pageTitle}
    >
      <section className="mb-5 flex flex-col justify-between gap-3 sm:mb-6 sm:flex-row sm:items-end">
        <div>
          <p className="max-w-2xl text-sm leading-6 text-muted">A thoughtful home for the things you want to come back to.</p>
          <p aria-live="polite" aria-atomic="true" className="mt-1.5 text-xs tabular-nums text-muted">
            {dashboard.loading
              ? 'Finding your saved links…'
              : `${dashboard.pagination.totalElements} ${dashboard.pagination.totalElements === 1 ? 'saved link' : 'saved links'}${dashboard.activeFilterCount ? ' in this view' : ' in your library'}`}
          </p>
        </div>
        {!dashboard.loading && hasBookmarks && (
          <span className="inline-flex min-h-8 items-center self-start rounded-full border border-line bg-surface px-3 text-xs font-medium text-muted sm:self-auto">
            Recently saved first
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
        <div role="alert" className="mb-5 rounded-control border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger">{favoriteError}</div>
      )}

      {dashboard.loading ? (
        <LoadingState />
      ) : dashboard.error ? (
        <ErrorState message={dashboard.error} onRetry={dashboard.refresh} />
      ) : dashboard.bookmarks.length === 0 && dashboard.activeFilterCount > 0 ? (
        <NoResultsState onClear={dashboard.clearFilters} />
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
            <div role="alert" className="mt-6 flex flex-col justify-between gap-3 rounded-control border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger sm:flex-row sm:items-center">
              <span>{dashboard.moreError}</span>
              <button type="button" onClick={dashboard.loadMore} className="font-semibold underline underline-offset-2">Try again</button>
            </div>
          )}
          <div className="mt-8 flex flex-col items-center gap-3">
            <p className="text-xs tabular-nums text-muted">Showing {dashboard.bookmarks.length} of {dashboard.pagination.totalElements}</p>
            {canLoadMore && (
              <button type="button" disabled={dashboard.loadingMore} onClick={dashboard.loadMore} className="button-secondary min-w-48">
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
      {collectionDialog && (
        <CollectionDialog
          key={collectionDialog.collection?.id || 'new-collection'}
          collection={collectionDialog.collection}
          onClose={closeCollectionDialog}
          onSave={saveCollection}
        />
      )}
      <DeleteCollectionDialog
        collection={pendingCollectionDelete}
        busy={deletingCollection}
        error={collectionDeleteError}
        onCancel={() => setPendingCollectionDelete(null)}
        onConfirm={confirmDeleteCollection}
      />
    </AppShell>
  );
}
