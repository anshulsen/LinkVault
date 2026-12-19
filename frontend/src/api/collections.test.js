import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCollection, deleteCollection, updateCollection } from './collections.js';

function jsonResponse(data, status = 200) {
  return { status, ok: status >= 200 && status < 300, json: async () => data };
}

afterEach(() => vi.unstubAllGlobals());

describe('collection API mutations', () => {
  it('uses the backend create, replace, and delete contracts', async () => {
    const collection = { name: 'Reading', description: 'Articles to read' };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ id: 'collection-1', ...collection }, 201))
      .mockResolvedValueOnce(jsonResponse({ id: 'collection-1', name: 'Saved', description: null }))
      .mockResolvedValueOnce({ status: 204, ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await createCollection(collection);
    await updateCollection('collection/1', { name: 'Saved', description: null });
    await deleteCollection('collection/1');

    expect(fetchMock.mock.calls.map(([url, options]) => [url, options.method])).toEqual([
      ['/api/collections', 'POST'],
      ['/api/collections/collection%2F1', 'PUT'],
      ['/api/collections/collection%2F1', 'DELETE'],
    ]);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(collection);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ name: 'Saved', description: null });
  });
});
