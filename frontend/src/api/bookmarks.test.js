import { afterEach, describe, expect, it, vi } from 'vitest';
import { listBookmarks } from './bookmarks.js';

afterEach(() => vi.unstubAllGlobals());

describe('listBookmarks', () => {
  it('serializes active filters and repeated unique tagIds', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ items: [], page: 0, size: 20, totalElements: 0, totalPages: 0 }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await listBookmarks({
      page: 2,
      size: 20,
      q: '  spring boot  ',
      collectionId: 'inbox',
      favorite: false,
      tagIds: ['tag-a', 'tag-b', 'tag-a'],
    });

    const requestUrl = new URL(fetchMock.mock.calls[0][0], 'http://localhost');
    expect(requestUrl.searchParams.get('page')).toBe('2');
    expect(requestUrl.searchParams.get('size')).toBe('20');
    expect(requestUrl.searchParams.get('q')).toBe('spring boot');
    expect(requestUrl.searchParams.get('collectionId')).toBe('inbox');
    expect(requestUrl.searchParams.get('favorite')).toBe('false');
    expect(requestUrl.searchParams.getAll('tagIds')).toEqual(['tag-a', 'tag-b']);
  });

  it('does not add filters when they are absent', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ items: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await listBookmarks();

    const requestUrl = new URL(fetchMock.mock.calls[0][0], 'http://localhost');
    expect([...requestUrl.searchParams.keys()]).toEqual(['page', 'size']);
  });
});
