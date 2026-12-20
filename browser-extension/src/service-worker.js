import { fetchCollections, saveBookmark } from './api.js';
import { getFreshSessionToken } from './auth.js';
import { DUPLICATE_MESSAGE, duplicateDetails } from './messages.js';

const SAVE_PAGE_MENU_ID = 'linkvault-save-page';
const SAVE_LINK_MENU_ID = 'linkvault-save-link';
const duplicateTargets = new Map();
const DUPLICATE_TARGET_PREFIX = 'notification:duplicate:';
let sessionTokenProvider = getFreshSessionToken;

export function setSessionTokenProvider(provider) {
  sessionTokenProvider = typeof provider === 'function' ? provider : getFreshSessionToken;
}

chrome.runtime.onInstalled.addListener(createContextMenus);
chrome.runtime.onStartup.addListener(createContextMenus);

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'linkvault:get-collections') {
    getSessionToken()
      .then((token) => {
        if (!token) throw Object.assign(new Error('Sign in to LinkVault to load your collections.'), { authRequired: true });
        return fetchCollections(fetch, token);
      })
      .then((collections) => sendResponse({ ok: true, collections }))
      .catch((error) => sendResponse(errorResponse(error)));
    return true;
  }

  if (message?.type === 'linkvault:save-bookmark') {
    save(message.url, message.collectionId)
      .then(sendResponse)
      .catch((error) => sendResponse({ ok: false, message: error.message }));
    return true;
  }

  return false;
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const url = info.menuItemId === SAVE_LINK_MENU_ID
    ? info.linkUrl
    : (tab?.url || info.pageUrl);
  return saveFromContextMenu(url);
});

chrome.notifications.onClosed.addListener(async (notificationId) => {
  duplicateTargets.delete(notificationId);
  await chrome.storage.local.remove(`${DUPLICATE_TARGET_PREFIX}${notificationId}`);
});

chrome.notifications.onClicked.addListener(async (notificationId) => {
  const storageKey = `${DUPLICATE_TARGET_PREFIX}${notificationId}`;
  const stored = await chrome.storage.local.get(storageKey);
  const url = stored[storageKey] || duplicateTargets.get(notificationId);
  duplicateTargets.delete(notificationId);
  await chrome.storage.local.remove(storageKey);
  if (url) chrome.tabs.create({ url });
  chrome.notifications.clear(notificationId);
});

function createContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: SAVE_PAGE_MENU_ID,
      title: 'Save page to LinkVault',
      contexts: ['page'],
      documentUrlPatterns: ['http://*/*', 'https://*/*'],
    });
    chrome.contextMenus.create({
      id: SAVE_LINK_MENU_ID,
      title: 'Save link to LinkVault',
      contexts: ['link'],
    });
  });
}

async function save(url, collectionId = null) {
  if (!isHttpUrl(url)) {
    return { ok: false, message: 'Only HTTP and HTTPS pages can be saved.' };
  }

  try {
    const token = await getSessionToken();
    if (!token) {
      return { ok: false, authRequired: true, message: 'Sign in to LinkVault to save bookmarks.' };
    }
    const bookmark = await saveBookmark({ url, collectionId }, fetch, token);
    return { ok: true, bookmark };
  } catch (error) {
    const existingBookmark = duplicateDetails(error);
    if (existingBookmark) {
      return { ok: false, duplicate: true, message: DUPLICATE_MESSAGE, existingBookmark };
    }
    return errorResponse(error);
  }
}

async function getSessionToken() {
  try {
    return await sessionTokenProvider();
  } catch {
    return null;
  }
}

function errorResponse(error) {
  const authRequired = error?.status === 401 || error?.problem?.authExpired || error?.authRequired;
  return {
    ok: false,
    authRequired: Boolean(authRequired),
    duplicate: Boolean(duplicateDetails(error)),
    message: authRequired
      ? 'Your LinkVault session has expired. Sign in again to continue.'
      : error?.message || 'LinkVault could not complete the request.',
  };
}

async function saveFromContextMenu(url) {
  const { lastCollectionId = null } = await chrome.storage.local.get('lastCollectionId');
  const result = await save(url, lastCollectionId);
  if (result.ok) {
    await showNotification('Saved to LinkVault', 'The page was added to your library.');
  } else if (result.duplicate) {
    await showNotification('Already saved', DUPLICATE_MESSAGE, result.existingBookmark?.url);
  } else {
    await showNotification('Could not save bookmark', result.message || 'LinkVault could not save this page.');
  }
}

async function showNotification(title, message, openUrl = null) {
  const notificationId = `linkvault-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  if (openUrl) {
    duplicateTargets.set(notificationId, openUrl);
    await chrome.storage.local.set({ [`${DUPLICATE_TARGET_PREFIX}${notificationId}`]: openUrl });
  }
  try {
    await chrome.notifications.create(notificationId, {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icon-128.png'),
      title,
      message: message.slice(0, 240),
      priority: 0,
    });
  } catch {
    if (openUrl) {
      await chrome.storage.local.remove(`${DUPLICATE_TARGET_PREFIX}${notificationId}`);
      duplicateTargets.delete(notificationId);
    }
    await chrome.action.setBadgeText({ text: title === 'Saved to LinkVault' ? '✓' : '!' });
    await chrome.action.setTitle({ title: `${title}: ${message}` });
  }
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
