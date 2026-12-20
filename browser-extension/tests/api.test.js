import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchCollections, saveBookmark } from '../src/api.js';
import { DUPLICATE_MESSAGE, duplicateDetails } from '../src/messages.js';

function jsonResponse(payload, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => payload };
}

test('loads every collection page through the existing API contract', async () => {
  const requests = [];
  const fetchMock = async (url) => {
    requests.push(url);
    const page = new URL(url).searchParams.get('page');
    return page === '0'
      ? jsonResponse({ items: [{ id: 'one', name: 'Reading' }], totalPages: 2 })
      : jsonResponse({ items: [{ id: 'two', name: 'Work' }], totalPages: 2 });
  };

  const collections = await fetchCollections(fetchMock);

  assert.deepEqual(collections.map(({ id }) => id), ['one', 'two']);
  assert.equal(requests.length, 2);
  assert.ok(requests.every((url) => url.startsWith('http://localhost:8080/api/collections')));
});

test('saves to Inbox without metadata overrides and uses collectionId when selected', async () => {
  const bodies = [];
  const fetchMock = async (_url, options) => {
    bodies.push(JSON.parse(options.body));
    return jsonResponse({ id: 'bookmark-1' }, 201);
  };

  await saveBookmark({ url: 'https://example.com/article' }, fetchMock);
  await saveBookmark({ url: 'https://example.com/other', collectionId: 'collection-1' }, fetchMock);

  assert.deepEqual(bodies, [
    { url: 'https://example.com/article' },
    { url: 'https://example.com/other', collectionId: 'collection-1' },
  ]);
});

test('exposes the same duplicate contract used by popup and context-menu feedback', () => {
  const error = {
    status: 409,
    problem: {
      code: 'duplicate_bookmark',
      existingBookmark: { id: 'bookmark-1', url: 'https://example.com', collectionId: null },
    },
  };

  assert.equal(DUPLICATE_MESSAGE, 'This URL is already saved in LinkVault.');
  assert.deepEqual(duplicateDetails(error), error.problem.existingBookmark);
  assert.equal(duplicateDetails({ status: 409, problem: { code: 'other_conflict' } }), null);
});

test('parses the backend duplicate ProblemDetail for popup and context-menu use', async () => {
  const existingBookmark = {
    id: 'bookmark-1',
    url: 'https://example.com/article',
    collectionId: 'collection-1',
  };

  await assert.rejects(
    saveBookmark(
      { url: existingBookmark.url },
      async () => jsonResponse({
        status: 409,
        detail: 'A bookmark with this URL already exists.',
        code: 'duplicate_bookmark',
        existingBookmark,
      }, 409),
    ),
    (error) => {
      assert.equal(error.status, 409);
      assert.deepEqual(duplicateDetails(error), existingBookmark);
      return true;
    },
  );
});

test('sends Clerk bearer tokens without changing the bookmark request body', async () => {
  let request;
  await saveBookmark(
    { url: 'https://example.com/article', collectionId: 'collection-1' },
    async (url, options) => {
      request = { url, options };
      return jsonResponse({ id: 'bookmark-1' }, 201);
    },
    'clerk-session-token',
  );

  assert.equal(request.options.headers.get('Authorization'), 'Bearer clerk-session-token');
  assert.deepEqual(JSON.parse(request.options.body), {
    url: 'https://example.com/article',
    collectionId: 'collection-1',
  });
});

test('marks expired Clerk sessions for sign-in recovery', async () => {
  await assert.rejects(
    fetchCollections(async () => jsonResponse({ detail: 'Unauthorized' }, 401), 'expired-token'),
    (error) => {
      assert.equal(error.status, 401);
      assert.equal(error.problem.authExpired, true);
      assert.match(error.message, /session has expired/);
      return true;
    },
  );
});

test('reports connection failures without exposing fetch internals', async () => {
  await assert.rejects(
    saveBookmark({ url: 'https://example.com' }, async () => { throw new Error('socket details'); }),
    { message: 'Could not connect to LinkVault. Check your connection and try again.' },
  );
});
