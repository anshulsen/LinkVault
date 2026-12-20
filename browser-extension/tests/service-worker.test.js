import assert from 'node:assert/strict';
import test from 'node:test';

function event() {
  const listeners = [];
  return { listeners, addListener: (listener) => listeners.push(listener) };
}

const notifications = [];
const menus = [];
const openedTabs = [];
const storageValues = new Map([['lastCollectionId', 'collection-2']]);
const fetchRequests = [];
const fetchResponses = [
  { ok: true, status: 201, payload: { id: 'bookmark-1' } },
  {
    ok: false,
    status: 409,
    payload: {
      status: 409,
      code: 'duplicate_bookmark',
      detail: 'A bookmark with this URL already exists.',
      existingBookmark: { id: 'bookmark-2', url: 'https://example.com/saved', collectionId: null },
    },
  },
];
const contextClicked = event();
const notificationClicked = event();
const notificationClosed = event();

const chromeMock = {
  runtime: {
    onInstalled: event(),
    onStartup: event(),
    onMessage: event(),
    getURL: (path) => `chrome-extension://test/${path}`,
  },
  contextMenus: {
    onClicked: contextClicked,
    removeAll: (callback) => callback(),
    create: (menu) => menus.push(menu),
  },
  notifications: {
    onClicked: notificationClicked,
    onClosed: notificationClosed,
    create: async (id, options) => {
      notifications.push({ id, ...options });
      return id;
    },
    clear: async () => true,
  },
  storage: {
    local: {
      get: async (key) => ({ [key]: storageValues.get(key) }),
      set: async (values) => Object.entries(values).forEach(([key, value]) => storageValues.set(key, value)),
      remove: async (key) => storageValues.delete(key),
    },
  },
  tabs: { create: async (tab) => openedTabs.push(tab) },
  action: {
    setBadgeText: async () => {},
    setTitle: async () => {},
  },
};

globalThis.chrome = chromeMock;
globalThis.fetch = async (url, options) => {
  const result = fetchResponses.shift();
  const body = options.body ? JSON.parse(options.body) : null;
  fetchRequests.push({
    url,
    body,
    authorization: new Headers(options.headers).get('Authorization'),
  });
  return {
    ok: result.ok,
    status: result.status,
    json: async () => result.payload,
    requestBody: body,
  };
};

const serviceWorker = await import('../src/service-worker.js');
serviceWorker.setSessionTokenProvider(async () => 'clerk-session-token');

test('context-menu saves notify on success and duplicate, and duplicate click opens existing URL', async () => {
  chromeMock.runtime.onInstalled.listeners[0]();
  assert.deepEqual(menus.map(({ id }) => id), ['linkvault-save-page', 'linkvault-save-link']);

  await contextClicked.listeners[0](
    { menuItemId: 'linkvault-save-page', pageUrl: 'https://example.com/new' },
    { url: 'https://example.com/new' },
  );
  assert.equal(notifications[0].title, 'Saved to LinkVault');
  assert.equal(notifications[0].message, 'The page was added to your library.');
  assert.deepEqual(fetchRequests[0].body, {
    url: 'https://example.com/new',
    collectionId: 'collection-2',
  });
  assert.equal(fetchRequests[0].authorization, 'Bearer clerk-session-token');

  await contextClicked.listeners[0](
    { menuItemId: 'linkvault-save-link', linkUrl: 'https://example.com/saved' },
    { url: 'https://example.com' },
  );
  assert.equal(notifications[1].title, 'Already saved');
  assert.equal(notifications[1].message, 'This URL is already saved in LinkVault.');
  assert.equal(storageValues.get(`notification:duplicate:${notifications[1].id}`), 'https://example.com/saved');

  await notificationClicked.listeners[0](notifications[1].id);
  assert.deepEqual(openedTabs, [{ url: 'https://example.com/saved' }]);
});

test('refuses collection requests without a valid Clerk session', async () => {
  serviceWorker.setSessionTokenProvider(async () => null);
  const requestCount = fetchRequests.length;
  const response = await new Promise((resolve) => {
    chromeMock.runtime.onMessage.listeners[0]({ type: 'linkvault:get-collections' }, {}, resolve);
  });

  assert.equal(response.ok, false);
  assert.equal(response.authRequired, true);
  assert.equal(fetchRequests.length, requestCount);
});
