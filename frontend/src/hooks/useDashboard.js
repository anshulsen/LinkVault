import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createBookmark as createBookmarkRequest,
  deleteBookmark as deleteBookmarkRequest,
  listBookmarks,
  updateBookmark as updateBookmarkRequest,
} from '../api/bookmarks.js';
import {
  createCollection as createCollectionRequest,
  deleteCollection as deleteCollectionRequest,
  listAllCollections,
  updateCollection as updateCollectionRequest,
} from '../api/collections.js';
import { listTags } from '../api/tags.js';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

function pageState(page) {
  return {
    page: page.page,
    size: page.size,
    totalElements: page.totalElements,
    totalPages: page.totalPages,
  };
}

export function useDashboard() {
  const [bookmarks, setBookmarks] = useState([]);
  const [collections, setCollections] = useState([]);
  const [collectionsLoading, setCollectionsLoading] = useState(true);
  const [collectionError, setCollectionError] = useState('');
  const [tags, setTags] = useState([]);
  const [tagError, setTagError] = useState('');
  const [pagination, setPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [moreError, setMoreError] = useState('');
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [favorite, setFavorite] = useState('');
  const [tagIds, setTagIds] = useState([]);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [updatingFavorites, setUpdatingFavorites] = useState(() => new Set());
  const generation = useRef(0);
  const collectionsGeneration = useRef(0);
  const loadMoreController = useRef(null);
  const loadingMoreRef = useRef(false);

  const criteria = useMemo(() => ({
    q: debouncedSearch.trim() || undefined,
    collectionId: collectionId || undefined,
    favorite: favorite === '' ? undefined : favorite === 'true',
    tagIds,
  }), [collectionId, debouncedSearch, favorite, tagIds]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchText), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  const refreshCollections = useCallback(async () => {
    const requestGeneration = ++collectionsGeneration.current;
    setCollectionsLoading(true);
    setCollectionError('');
    try {
      const items = await listAllCollections();
      if (requestGeneration === collectionsGeneration.current) setCollections(items);
      return items;
    } catch (requestError) {
      if (requestGeneration === collectionsGeneration.current) {
        setCollectionError(requestError.message || 'Could not load collections.');
      }
      return null;
    } finally {
      if (requestGeneration === collectionsGeneration.current) setCollectionsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    refreshCollections();
    listTags()
      .then((items) => { if (active) { setTags(items); setTagError(''); } })
      .catch((requestError) => { if (active) setTagError(requestError.message || 'Could not load tags.'); });
    return () => {
      active = false;
      collectionsGeneration.current += 1;
    };
  }, [refreshCollections]);

  useEffect(() => {
    const requestGeneration = ++generation.current;
    const controller = new AbortController();
    loadMoreController.current?.abort();
    loadingMoreRef.current = false;
    setLoadingMore(false);
    setLoading(true);
    setError('');
    setMoreError('');

    listBookmarks({ page: 0, size: PAGE_SIZE, ...criteria, signal: controller.signal })
      .then((bookmarkPage) => {
        if (requestGeneration !== generation.current) return;
        setBookmarks(bookmarkPage.items);
        setPagination(pageState(bookmarkPage));
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError' && requestGeneration === generation.current) {
          setError(requestError.message || 'Could not load your LinkVault dashboard.');
        }
      })
      .finally(() => {
        if (requestGeneration === generation.current) setLoading(false);
      });

    return () => {
      controller.abort();
      loadMoreController.current?.abort();
      if (generation.current === requestGeneration) generation.current += 1;
    };
  }, [criteria, refreshVersion]);

  const refresh = useCallback(() => setRefreshVersion((version) => version + 1), []);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || pagination.page + 1 >= pagination.totalPages) return;
    loadingMoreRef.current = true;
    const requestGeneration = generation.current;
    const controller = new AbortController();
    loadMoreController.current = controller;
    setLoadingMore(true);
    setMoreError('');
    try {
      const nextPage = await listBookmarks({
        page: pagination.page + 1,
        size: PAGE_SIZE,
        ...criteria,
        signal: controller.signal,
      });
      if (requestGeneration !== generation.current) return;
      setBookmarks((current) => [...current, ...nextPage.items]);
      setPagination(pageState(nextPage));
    } catch (requestError) {
      if (requestError.name !== 'AbortError' && requestGeneration === generation.current) {
        setMoreError(requestError.message || 'Could not load more bookmarks.');
      }
    } finally {
      if (requestGeneration === generation.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [criteria, pagination]);

  const setSearch = useCallback((value) => setSearchText(value), []);
  const setCollectionFilter = useCallback((value) => setCollectionId(value), []);
  const setFavoriteFilter = useCallback((value) => setFavorite(value), []);
  const toggleTag = useCallback((id) => {
    setTagIds((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current, id]);
  }, []);
  const clearFilters = useCallback(() => {
    setSearchText('');
    setDebouncedSearch('');
    setCollectionId('');
    setFavorite('');
    setTagIds([]);
  }, []);

  const addBookmark = useCallback(async (request) => {
    const created = await createBookmarkRequest(request);
    refresh();
    return created;
  }, [refresh]);

  const editBookmark = useCallback(async (id, request) => {
    const updated = await updateBookmarkRequest(id, request);
    refresh();
    return updated;
  }, [refresh]);

  const removeBookmark = useCallback(async (id) => {
    await deleteBookmarkRequest(id);
    refresh();
  }, [refresh]);

  const addCollection = useCallback(async (request) => {
    const created = await createCollectionRequest(request);
    await refreshCollections();
    refresh();
    return created;
  }, [refresh, refreshCollections]);

  const editCollection = useCallback(async (id, request) => {
    const updated = await updateCollectionRequest(id, request);
    await refreshCollections();
    refresh();
    return updated;
  }, [refresh, refreshCollections]);

  const removeCollection = useCallback(async (id) => {
    await deleteCollectionRequest(id);
    await refreshCollections();
    setCollectionId((selectedId) => selectedId === id ? 'inbox' : selectedId);
    refresh();
  }, [refresh, refreshCollections]);

  const toggleFavorite = useCallback(async (bookmark) => {
    setUpdatingFavorites((current) => new Set(current).add(bookmark.id));
    try {
      await updateBookmarkRequest(bookmark.id, {
        url: bookmark.url,
        title: bookmark.title ?? null,
        description: bookmark.description ?? null,
        isFavorite: !bookmark.isFavorite,
        collectionId: bookmark.collectionId ?? null,
        tagIds: (bookmark.tags || []).map((tag) => tag.id),
      });
      refresh();
    } catch (requestError) {
      if (requestError.status === 409) {
        refresh();
        return;
      }
      throw requestError;
    } finally {
      setUpdatingFavorites((current) => {
        const next = new Set(current);
        next.delete(bookmark.id);
        return next;
      });
    }
  }, [refresh]);

  const activeFilterCount = Number(Boolean(searchText.trim()))
    + Number(Boolean(collectionId))
    + Number(favorite !== '')
    + tagIds.length;

  return {
    bookmarks,
    collections,
    collectionsLoading,
    collectionError,
    tags,
    tagError,
    pagination,
    loading,
    loadingMore,
    error,
    moreError,
    searchText,
    collectionId,
    favorite,
    tagIds,
    activeFilterCount,
    updatingFavorites,
    refresh,
    refreshCollections,
    loadMore,
    setSearch,
    setCollectionFilter,
    setFavoriteFilter,
    toggleTag,
    clearFilters,
    addBookmark,
    editBookmark,
    removeBookmark,
    addCollection,
    editCollection,
    removeCollection,
    toggleFavorite,
  };
}
