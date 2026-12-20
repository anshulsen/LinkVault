import { createClerkClient } from '@clerk/chrome-extension/client';
import { CLERK_FRONTEND_API, CLERK_PUBLISHABLE_KEY, WEB_APP_ORIGIN } from './config.js';
import { resolveSaveUrl, validateHttpUrl } from './url-selection.js';
import { applyTheme, getThemePreference, saveThemePreference } from './theme.js';
import { DUPLICATE_MESSAGE } from './messages.js';

const titleElement = document.querySelector('#page-title');
const urlElement = document.querySelector('#page-url');
const customUrlInput = document.querySelector('#custom-url');
const customUrlError = document.querySelector('#custom-url-error');
const saveTargetHint = document.querySelector('#save-target');
const collectionSelect = document.querySelector('#collection-select');
const saveButton = document.querySelector('#save-button');
const saveButtonLabel = document.querySelector('#save-button-label');
const saveSpinner = document.querySelector('#save-spinner');
const statusElement = document.querySelector('#status');
const openExistingButton = document.querySelector('#open-existing');
const authPrompt = document.querySelector('#auth-prompt');
const authDescription = document.querySelector('#auth-description');
const signInButton = document.querySelector('#sign-in-button');
const accountCard = document.querySelector('#account-card');
const accountName = document.querySelector('#account-name');
const accountEmail = document.querySelector('#account-email');
const signOutButton = document.querySelector('#sign-out-button');
const themeSelect = document.querySelector('#theme-select');

let activeUrl = null;
let collectionsById = new Map();
let clerk = null;
let isAuthenticated = false;
let isSaving = false;
let authExpired = false;
let authMessage = '';
let lastLoadedUserId = '';
let themePreference = getThemePreference();
const colorScheme = window.matchMedia?.('(prefers-color-scheme: dark)');

function systemPrefersDark() {
  return Boolean(colorScheme?.matches);
}

function updateTheme(preference = themePreference) {
  themePreference = preference;
  applyTheme(preference, document.documentElement, systemPrefersDark());
  themeSelect.value = preference;
}

themeSelect.addEventListener('change', () => {
  if (!saveThemePreference(themeSelect.value)) return;
  updateTheme(themeSelect.value);
});
colorScheme?.addEventListener('change', () => {
  if (themePreference === 'system') updateTheme('system');
});
updateTheme();

customUrlInput.addEventListener('input', () => {
  openExistingButton.hidden = true;
  statusElement.hidden = true;
  updateSaveTarget();
});
saveButton.addEventListener('click', saveSelectedUrl);
signInButton.addEventListener('click', openSignIn);
signOutButton.addEventListener('click', signOut);
document.querySelector('#open-library').addEventListener('click', () => openWebApp('/'));
collectionSelect.addEventListener('change', () => {
  const lastCollectionId = collectionSelect.value || null;
  chrome.storage.local.set({ lastCollectionId });
});

initialize();

async function initialize() {
  let stored = {};
  try {
    const [tabs, saved] = await Promise.all([
      chrome.tabs.query({ active: true, currentWindow: true }),
      chrome.storage.local.get('lastCollectionId'),
    ]);
    stored = saved || {};
    const activeTab = tabs[0];
    const pageValidation = validateHttpUrl(activeTab?.url);
    activeUrl = pageValidation.valid ? activeTab.url : null;
    titleElement.textContent = activeTab?.title?.trim() || 'Untitled page';

    if (activeUrl) {
      urlElement.href = activeUrl;
      urlElement.textContent = activeUrl;
      urlElement.hidden = false;
    } else {
      urlElement.removeAttribute('href');
      urlElement.textContent = 'This page cannot be saved directly. Paste a link below.';
      urlElement.hidden = false;
    }
  } catch {
    titleElement.textContent = 'Active page unavailable';
    urlElement.removeAttribute('href');
    urlElement.textContent = 'Paste a link below to save a bookmark.';
    urlElement.hidden = false;
  }

  updateSaveTarget();
  await initializeClerk(stored.lastCollectionId);
}

async function initializeClerk(lastCollectionId) {
  if (!CLERK_PUBLISHABLE_KEY || !CLERK_FRONTEND_API || !WEB_APP_ORIGIN) {
    authMessage = 'The extension needs its Clerk production configuration before you can sign in.';
    renderSignedOut();
    return;
  }

  try {
    clerk = createClerkClient({
      publishableKey: CLERK_PUBLISHABLE_KEY,
      syncHost: WEB_APP_ORIGIN,
    });
    await clerk.load({
      afterSignOutUrl: chrome.runtime.getURL('popup.html'),
      signInForceRedirectUrl: chrome.runtime.getURL('popup.html'),
      signUpForceRedirectUrl: chrome.runtime.getURL('popup.html'),
      allowedRedirectProtocols: ['chrome-extension:'],
    });
    clerk.addListener(() => refreshAuthState(lastCollectionId));
    await refreshAuthState(lastCollectionId);
  } catch {
    authMessage = 'Could not check your LinkVault session. Check your connection and reopen the popup.';
    renderSignedOut();
  }
}

async function refreshAuthState(lastCollectionId) {
  const user = clerk?.user;
  const sessionAvailable = Boolean(clerk?.session);
  authExpired = false;
  authMessage = '';

  if (!sessionAvailable) {
    isAuthenticated = false;
    lastLoadedUserId = '';
    renderSignedOut();
    return;
  }

  isAuthenticated = true;
  authPrompt.hidden = true;
  accountCard.hidden = false;
  accountName.textContent = user?.fullName || user?.firstName || 'LinkVault account';
  accountEmail.textContent = user?.primaryEmailAddress?.emailAddress || 'Connected';
  signOutButton.disabled = false;
  updateSaveTarget();

  const userId = user?.id || 'current-user';
  if (userId !== lastLoadedUserId) {
    lastLoadedUserId = userId;
    await loadCollections(lastCollectionId);
  }
}

function renderSignedOut() {
  isAuthenticated = false;
  accountCard.hidden = true;
  authPrompt.hidden = false;
  authDescription.textContent = authMessage || (authExpired
    ? 'Your session expired. Sign in again to keep saving to your library.'
    : 'Sign in to save bookmarks to your personal library.');
  signInButton.hidden = !WEB_APP_ORIGIN;
  signInButton.disabled = false;
  setCollectionPlaceholder('Sign in to load your collections');
  updateSaveTarget();
}

async function loadCollections(selectedId = null) {
  collectionSelect.disabled = true;
  setCollectionPlaceholder('Loading collections…');
  const collectionResult = await sendMessage({ type: 'linkvault:get-collections' });
  if (collectionResult?.ok) {
    collectionsById = new Map(collectionResult.collections.map((collection) => [collection.id, collection]));
    renderCollections(collectionResult.collections, selectedId);
    return;
  }

  if (collectionResult?.authRequired) {
    requireSignIn(collectionResult.message);
    return;
  }

  setCollectionPlaceholder('Collections unavailable');
  showStatus(collectionResult?.message || 'Could not load collections from LinkVault.', 'error');
}

function setCollectionPlaceholder(label) {
  collectionSelect.replaceChildren(new Option(label, ''));
  collectionSelect.value = '';
  collectionSelect.disabled = true;
}

function renderCollections(collections, selectedId) {
  const fragment = document.createDocumentFragment();
  fragment.append(new Option('Inbox', ''));
  for (const collection of collections) {
    fragment.append(new Option(collection.name, collection.id));
  }
  collectionSelect.replaceChildren(fragment);
  collectionSelect.value = collectionsById.has(selectedId) ? selectedId : '';
  collectionSelect.disabled = false;
}

function updateSaveTarget() {
  const selection = resolveSaveUrl(customUrlInput.value, activeUrl);
  if (!isAuthenticated) {
    saveTargetHint.textContent = 'Sign in to save links to your library.';
  } else if (selection.source === 'custom') {
    saveTargetHint.textContent = 'The pasted link will be saved instead of the current page.';
  } else if (selection.source === 'active') {
    saveTargetHint.textContent = 'Saving the current page shown above.';
  } else {
    saveTargetHint.textContent = 'Paste a valid link to enable saving.';
  }

  customUrlError.textContent = selection.error || '';
  customUrlError.hidden = selection.valid;
  customUrlInput.setAttribute('aria-invalid', String(!selection.valid));
  saveButton.disabled = isSaving || !isAuthenticated || !selection.valid;
  return selection;
}

async function saveSelectedUrl() {
  const selection = updateSaveTarget();
  if (!selection.valid || !isAuthenticated) return;

  isSaving = true;
  customUrlInput.disabled = true;
  collectionSelect.disabled = true;
  openExistingButton.hidden = true;
  saveSpinner.hidden = false;
  saveButtonLabel.textContent = 'Saving…';
  updateSaveTarget();
  showStatus('Saving your bookmark…');

  const collectionId = collectionSelect.value || null;
  const collectionName = collectionId ? collectionsById.get(collectionId)?.name || 'your collection' : 'Inbox';
  const result = await sendMessage({
    type: 'linkvault:save-bookmark',
    url: selection.url,
    collectionId,
  });

  if (result?.ok) {
    if (selection.source === 'custom') customUrlInput.value = '';
    updateSaveTarget();
    showStatus(`Saved to ${collectionName}.`);
  } else if (result?.duplicate) {
    const existing = result.existingBookmark;
    const existingCollection = collectionsById.get(existing?.collectionId);
    showStatus(`${DUPLICATE_MESSAGE}${existingCollection ? ` Existing collection: ${existingCollection.name}.` : ''}`, 'duplicate');
    if (existing?.url) {
      openExistingButton.hidden = false;
      openExistingButton.onclick = () => chrome.tabs.create({ url: existing.url });
    }
  } else if (result?.authRequired) {
    requireSignIn(result.message);
  } else {
    showStatus(result?.message || 'LinkVault could not save this page.', 'error');
  }

  isSaving = false;
  customUrlInput.disabled = false;
  collectionSelect.disabled = !isAuthenticated || collectionSelect.options.length <= 1 && collectionSelect.options[0]?.textContent !== 'Inbox';
  saveSpinner.hidden = true;
  saveButtonLabel.textContent = 'Save bookmark';
  updateSaveTarget();
}

function requireSignIn(message) {
  authExpired = true;
  authMessage = message || '';
  renderSignedOut();
  showStatus(authMessage || 'Your LinkVault session has expired. Sign in again to continue.', 'error');
}

function showStatus(message, kind = 'success') {
  statusElement.textContent = message;
  statusElement.className = `status${kind === 'success' ? '' : ` ${kind}`}`;
  statusElement.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  statusElement.hidden = false;
}

function openSignIn() {
  if (!WEB_APP_ORIGIN) {
    authMessage = 'The LinkVault sign-in URL is not configured in this build.';
    renderSignedOut();
    return;
  }
  openWebApp('/?auth=sign-in');
}

function openWebApp(path) {
  if (!WEB_APP_ORIGIN) return;
  chrome.tabs.create({ url: new URL(path, `${WEB_APP_ORIGIN}/`).href });
}

async function signOut() {
  if (!clerk) return;
  signOutButton.disabled = true;
  try {
    await clerk.signOut();
    authExpired = false;
    authMessage = '';
    renderSignedOut();
    showStatus('You have signed out of LinkVault.');
  } catch {
    signOutButton.disabled = false;
    showStatus('Could not sign out. Please try again.', 'error');
  }
}

function sendMessage(message) {
  return chrome.runtime.sendMessage(message).catch(() => ({
    ok: false,
    message: 'Could not connect to the LinkVault extension service. Try reopening the popup.',
  }));
}
