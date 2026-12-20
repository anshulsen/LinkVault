import { SignIn, SignUp, useAuth } from '@clerk/react';
import { useEffect, useLayoutEffect, useState } from 'react';
import { setAuthTokenProvider } from './api/client.js';
import AppShell from './components/AppShell.jsx';
import Icon from './components/Icon.jsx';
import BookmarkFilters from './components/BookmarkFilters.jsx';
import BookmarkFormDialog from './components/BookmarkFormDialog.jsx';
import BookmarkGrid from './components/BookmarkGrid.jsx';
import CollectionDialog from './components/CollectionDialog.jsx';
import DeleteCollectionDialog from './components/DeleteCollectionDialog.jsx';
import DeleteConfirmationDialog from './components/DeleteConfirmationDialog.jsx';
import { EmptyState, ErrorState, LoadingState, NoResultsState } from './components/StateMessage.jsx';
import { useDashboard } from './hooks/useDashboard.js';
import BrowserExtensionPage from './components/BrowserExtensionPage.jsx';
import LegalPage from './components/LegalPage.jsx';
import SiteFooter from './components/SiteFooter.jsx';

const AUTH_LOADING_DELAY_MS = 250;

const CLERK_APPEARANCE = {
  variables: {
    colorPrimary: '#486b53',
    colorBackground: 'rgb(var(--color-surface))',
    colorText: 'rgb(var(--color-ink))',
    colorTextSecondary: 'rgb(var(--color-muted))',
    colorInputBackground: 'rgb(var(--color-surface))',
    colorInputText: 'rgb(var(--color-ink))',
    colorDanger: 'rgb(var(--color-danger))',
    borderRadius: '0.75rem',
    fontFamily: 'inherit',
  },
  elements: {
    rootBox: 'w-full',
    cardBox: 'w-full',
    card: 'w-full gap-5 rounded-none border-0 bg-transparent p-0 shadow-none',
    headerTitle: 'text-xl font-semibold tracking-[-0.025em] text-ink',
    headerSubtitle: 'text-sm leading-6 text-muted',
    socialButtonsBlockButton: 'min-h-11 rounded-control border border-line bg-surface text-sm font-semibold text-ink shadow-none transition-colors hover:bg-surface-soft',
    dividerLine: 'bg-line',
    dividerText: 'text-xs text-muted',
    formFieldLabel: 'text-xs font-semibold text-muted-strong',
    formFieldInput: 'h-11 rounded-control border-line bg-surface text-sm text-ink shadow-none focus:border-accent focus:ring-accent/20',
    formButtonPrimary: 'min-h-11 rounded-control bg-accent text-sm font-semibold text-white shadow-sm hover:bg-accent-hover',
    formFieldError: 'text-xs text-danger',
    alert: 'rounded-control border border-danger/20 bg-danger-soft',
    alertText: 'text-sm text-danger',
    footerActionLink: 'font-semibold text-accent hover:text-accent-hover',
  },
};

function getAuthViewFromLocation() {
  return new URLSearchParams(window.location.search).get('auth') === 'sign-up'
    ? 'sign-up'
    : 'sign-in';
}

export default function App() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [authView, setAuthView] = useState(getAuthViewFromLocation);
  const [showAuthLoading, setShowAuthLoading] = useState(false);

  useEffect(() => {
    if (isLoaded) {
      setShowAuthLoading(false);
      return undefined;
    }

    const timeout = window.setTimeout(() => setShowAuthLoading(true), AUTH_LOADING_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [isLoaded]);

  useEffect(() => {
    const syncAuthView = () => setAuthView(getAuthViewFromLocation());
    window.addEventListener('popstate', syncAuthView);
    return () => window.removeEventListener('popstate', syncAuthView);
  }, []);

  useLayoutEffect(() => {
    setAuthTokenProvider(isSignedIn ? getToken : null);
    return () => setAuthTokenProvider(null);
  }, [getToken, isSignedIn]);

  if (new URLSearchParams(window.location.search).get('page') === 'extension') {
    return <BrowserExtensionPage />;
  }

  if (window.location.pathname === '/privacy') return <LegalPage page="privacy" />;
  if (window.location.pathname === '/terms') return <LegalPage page="terms" />;

  if (!isLoaded) {
    if (!showAuthLoading) {
      return <main aria-busy="true" className="min-h-screen bg-canvas" />;
    }

    return (
      <main aria-busy="true" className="grid min-h-screen place-items-center bg-canvas px-4" role="status">
        <div className="flex items-center gap-3 rounded-control border border-line bg-surface px-4 py-3 text-sm text-muted shadow-sm">
          <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-accent" />
          <span>Loading your account…</span>
        </div>
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="relative grid min-h-[100svh] place-items-center overflow-hidden bg-canvas px-4 py-8 text-ink sm:px-6 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-accent/10 to-transparent" />
        <section aria-label="LinkVault authentication" className="relative w-full max-w-[480px] rounded-card border border-line bg-surface p-5 shadow-card sm:p-8">
          <header className="mb-7 flex items-center gap-3">
            <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-control bg-accent text-white shadow-sm">
              <Icon name="bookmark" size={19} strokeWidth={1.9} />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-[-0.02em] text-ink">LinkVault</p>
              <p className="mt-0.5 text-xs text-muted">Your personal library</p>
            </div>
          </header>
          {authView === 'sign-in'
            ? <SignIn appearance={CLERK_APPEARANCE} routing="hash" />
            : <SignUp appearance={CLERK_APPEARANCE} routing="hash" />}
          <p className="mt-5 border-t border-line pt-4 text-center text-sm text-muted">
            {authView === 'sign-in' ? 'New to LinkVault?' : 'Already have an account?'}{' '}
            <button
              className="rounded-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:ring-2 focus-visible:ring-accent/30"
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
          <p className="mt-5 text-center text-sm text-muted">
            Looking for the browser add-on?{' '}
            <a className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover" href="/?page=extension">Explore LinkVault for Chrome</a>
          </p>
          <SiteFooter className="mt-6 border-t border-line pt-4" />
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
