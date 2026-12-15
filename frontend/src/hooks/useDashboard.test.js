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

function setupFetch({ putStatus = 200 } = {}) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const path = String(url);
    if (options.method === 'PUT') return jsonResponse(putStatus === 409 ? { detail: 'Conflict' } : bookmark, putStatus);
    if (path.startsWith('/api/bookmarks?')) {
      return jsonResponse({ items: [bookmark], page: 0, size: 20, totalElements: 1, totalPages: 1 });
    }
    if (path.startsWith('/api/collections?')) {
      return jsonResponse({ items: [], page: 0, size: 100, totalElements: 0, totalPages: 0 });
    }
    if (path === '/api/tags') return jsonResponse([{ id: 'tag-1', name: 'Java' }]);
    throw new Error(`Unexpected request ${path}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('useDashboard', () => {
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
