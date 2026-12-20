import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDashboard } from './useDashboard.js';

const bookmark = {
  id: 'bookmark-1',
  url: 'https://example.com/article',
  title: 'Example title',
  description: 'Saved description',
  domain: 'example.com',
  imageUrl: 'https://example.com/preview.png',
  isFavorite: false,
  collectionId: 'collection-1',
  tags: [{ id: 'tag-1', name: 'Java' }],
};

function jsonResponse(data, status = 200) {
  return { status, ok: status >= 200 && status < 300, json: async () => data };
}

function setupFetch({ putStatus = 200, initialCollections = [], emptyLibrary = false, listStatus = 200 } = {}) {
  const collections = [...initialCollections];
  const fetchMock = vi.fn(async (url, options = {}) => {
    const path = String(url);
    if (path === '/api/collections' && options.method === 'POST') {
      const created = { id: 'collection-new', ...JSON.parse(options.body) };
      collections.push(created);
      return jsonResponse(created, 201);
    }
    if (path.startsWith('/api/collections/') && options.method === 'PUT') {
      const id = decodeURIComponent(path.split('/').at(-1));
      const index = collections.findIndex((item) => item.id === id);
      const updated = { ...collections[index], ...JSON.parse(options.body) };
      collections[index] = updated;
      return jsonResponse(updated);
    }
    if (path.startsWith('/api/collections/') && options.method === 'DELETE') {
      const id = decodeURIComponent(path.split('/').at(-1));
      const index = collections.findIndex((item) => item.id === id);
      if (index >= 0) collections.splice(index, 1);
      return { status: 204, ok: true };
    }
    if (options.method === 'PUT') return jsonResponse(putStatus === 409 ? { detail: 'Conflict' } : bookmark, putStatus);
    if (listStatus !== 200 && (path.startsWith('/api/bookmarks?')
      || path.startsWith('/api/collections?') || path === '/api/tags')) {
      return jsonResponse({ detail: 'Route not found' }, listStatus);
    }
    if (path.startsWith('/api/bookmarks?')) {
      return emptyLibrary
        ? jsonResponse({ items: [], page: 0, size: 20, totalElements: 0, totalPages: 0 })
        : jsonResponse({ items: [bookmark], page: 0, size: 20, totalElements: 1, totalPages: 1 });
    }
    if (path.startsWith('/api/collections?')) {
      return jsonResponse({
        items: collections,
        page: 0,
        size: 100,
        totalElements: collections.length,
        totalPages: collections.length ? 1 : 0,
      });
    }
    if (path === '/api/tags') return jsonResponse(emptyLibrary ? [] : [{ id: 'tag-1', name: 'Java' }]);
    throw new Error(`Unexpected request ${path}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('useDashboard', () => {
  it('treats successful empty list responses as valid empty state', async () => {
    const fetchMock = setupFetch({ emptyLibrary: true });
    const { result } = renderHook(() => useDashboard());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.collectionsLoading).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    expect(result.current.bookmarks).toEqual([]);
    expect(result.current.collections).toEqual([]);
    expect(result.current.tags).toEqual([]);
    expect(result.current.error).toBe('');
    expect(result.current.collectionError).toBe('');
    expect(result.current.tagError).toBe('');
  });

  it('keeps genuine list endpoint 404 responses as errors', async () => {
    setupFetch({ listStatus: 404 });
    const { result } = renderHook(() => useDashboard());

    await waitFor(() => {
      expect(result.current.error).toBe('Route not found');
      expect(result.current.collectionError).toBe('Route not found');
      expect(result.current.tagError).toBe('Route not found');
    });
  });

  it('preserves bookmark fields in favorite PUT and refreshes the results', async () => {
    const fetchMock = setupFetch();
    const { result } = renderHook(() => useDashboard());
    await waitFor(() => expect(result.current.bookmarks).toHaveLength(1));

    await act(async () => result.current.toggleFavorite(bookmark));

    const putCall = fetchMock.mock.calls.find(([, options]) => options.method === 'PUT');
    const body = JSON.parse(putCall[1].body);
    expect(body).toEqual({
      url: bookmark.url,
      title: bookmark.title,
      description: bookmark.description,
      isFavorite: true,
      collectionId: bookmark.collectionId,
      tagIds: ['tag-1'],
    });
    await waitFor(() => expect(fetchMock.mock.calls.filter(([url]) => String(url).startsWith('/api/bookmarks?')).length).toBeGreaterThan(1));
  });

  it('refreshes after a 409 favorite conflict', async () => {
    const fetchMock = setupFetch({ putStatus: 409 });
    const { result } = renderHook(() => useDashboard());
    await waitFor(() => expect(result.current.bookmarks).toHaveLength(1));
    const initialListRequests = fetchMock.mock.calls.filter(([url]) => String(url).startsWith('/api/bookmarks?')).length;

    await act(async () => result.current.toggleFavorite(bookmark));

    await waitFor(() => expect(fetchMock.mock.calls.filter(([url]) => String(url).startsWith('/api/bookmarks?')).length).toBe(initialListRequests + 1));
  });

  it('creates and renames collections, refreshing collections and bookmark results', async () => {
    const fetchMock = setupFetch();
    const { result } = renderHook(() => useDashboard());
    await waitFor(() => expect(result.current.collectionsLoading).toBe(false));
    const initialBookmarkRequests = fetchMock.mock.calls.filter(([url]) => String(url).startsWith('/api/bookmarks?')).length;

    await act(async () => result.current.addCollection({ name: 'Reading', description: null }));
    expect(result.current.collections).toEqual([{ id: 'collection-new', name: 'Reading', description: null }]);

    await act(async () => result.current.editCollection('collection-new', { name: 'Saved', description: null }));
    expect(result.current.collections[0].name).toBe('Saved');
    expect(fetchMock.mock.calls.some(([url, options]) => String(url) === '/api/collections' && options.method === 'POST')).toBe(true);
    expect(fetchMock.mock.calls.some(([url, options]) => String(url).endsWith('/collection-new') && options.method === 'PUT')).toBe(true);
    await waitFor(() => expect(fetchMock.mock.calls.filter(([url]) => String(url).startsWith('/api/bookmarks?')).length).toBe(initialBookmarkRequests + 2));
  });

  it('deletes a selected collection and moves the dashboard filter to Inbox', async () => {
    const selectedCollection = { id: 'collection-1', name: 'Reading' };
    const fetchMock = setupFetch({ initialCollections: [selectedCollection] });
    const { result } = renderHook(() => useDashboard());
    await waitFor(() => expect(result.current.collectionsLoading).toBe(false));

    act(() => result.current.setCollectionFilter(selectedCollection.id));
    await waitFor(() => {
      const requestUrl = new URL(fetchMock.mock.calls
        .filter(([url]) => String(url).startsWith('/api/bookmarks?'))
        .at(-1)[0], 'http://localhost');
      expect(requestUrl.searchParams.get('collectionId')).toBe(selectedCollection.id);
    });

    await act(async () => result.current.removeCollection(selectedCollection.id));

    expect(result.current.collectionId).toBe('inbox');
    expect(result.current.collections).toEqual([]);
    await waitFor(() => {
      const requestUrl = new URL(fetchMock.mock.calls
        .filter(([url]) => String(url).startsWith('/api/bookmarks?'))
        .at(-1)[0], 'http://localhost');
      expect(requestUrl.searchParams.get('collectionId')).toBe('inbox');
    });
    expect(fetchMock.mock.calls.some(([url, options]) => String(url).endsWith('/collection-1') && options.method === 'DELETE')).toBe(true);
  });

  it('requests the selected collection, favorite state and tag as server filters', async () => {
    const fetchMock = setupFetch();
    const { result } = renderHook(() => useDashboard());
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      result.current.setCollectionFilter('inbox');
      result.current.setFavoriteFilter('false');
      result.current.toggleTag('tag-1');
    });

    await waitFor(() => {
      const requestUrl = new URL(fetchMock.mock.calls
        .filter(([url]) => String(url).startsWith('/api/bookmarks?'))
        .at(-1)[0], 'http://localhost');
      expect(requestUrl.searchParams.get('collectionId')).toBe('inbox');
      expect(requestUrl.searchParams.get('favorite')).toBe('false');
      expect(requestUrl.searchParams.getAll('tagIds')).toEqual(['tag-1']);
    });
  });
});
