import { DUPLICATE_MESSAGE } from './messages.js';
import { resolveSaveUrl, validateHttpUrl } from './url-selection.js';

const titleElement = document.querySelector('#page-title');
const urlElement = document.querySelector('#page-url');
const customUrlInput = document.querySelector('#custom-url');
const customUrlError = document.querySelector('#custom-url-error');
const saveTargetHint = document.querySelector('#save-target');
const collectionSelect = document.querySelector('#collection-select');
const saveButton = document.querySelector('#save-button');
const statusElement = document.querySelector('#status');
const openExistingButton = document.querySelector('#open-existing');

let activeUrl = null;
let collectionsById = new Map();
let isSaving = false;

customUrlInput.addEventListener('input', () => {
  openExistingButton.hidden = true;
  statusElement.hidden = true;
  updateSaveTarget();
});
saveButton.addEventListener('click', saveSelectedUrl);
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
    } else {
      urlElement.textContent = 'This page cannot be saved directly. Paste a link below.';
    }
  } catch {
    titleElement.textContent = 'Active page unavailable';
    urlElement.textContent = 'Paste a link below to save a bookmark.';
  }

  updateSaveTarget();
  const collectionResult = await sendMessage({ type: 'linkvault:get-collections' });
  if (collectionResult?.ok) {
    collectionsById = new Map(collectionResult.collections.map((collection) => [collection.id, collection]));
    renderCollections(collectionResult.collections, stored.lastCollectionId);
  } else {
    showStatus(collectionResult?.message || 'Could not load collections from LinkVault.', true);
  }
}

function renderCollections(collections, selectedId) {
  const fragment = document.createDocumentFragment();
  fragment.append(new Option('Inbox', ''));
  for (const collection of collections) {
    fragment.append(new Option(collection.name, collection.id));
  }
  collectionSelect.replaceChildren(fragment);
  collectionSelect.value = collectionsById.has(selectedId) ? selectedId : '';
}

function updateSaveTarget() {
  const selection = resolveSaveUrl(customUrlInput.value, activeUrl);
  if (selection.source === 'custom') {
    saveTargetHint.textContent = 'The pasted link will be saved instead of the current page.';
  } else if (selection.source === 'active') {
    saveTargetHint.textContent = 'Saving the current page shown above.';
  } else {
    saveTargetHint.textContent = 'Paste a valid link to enable saving.';
  }

  customUrlError.textContent = selection.error || '';
  customUrlError.hidden = selection.valid;
  customUrlInput.setAttribute('aria-invalid', String(!selection.valid));
  saveButton.disabled = isSaving || !selection.valid;
  return selection;
}

async function saveSelectedUrl() {
  const selection = updateSaveTarget();
  if (!selection.valid) return;

  isSaving = true;
  customUrlInput.disabled = true;
  collectionSelect.disabled = true;
  openExistingButton.hidden = true;
  updateSaveTarget();
  showStatus('Saving bookmark…');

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
    showStatus(`${DUPLICATE_MESSAGE}${existingCollection ? ` Existing collection: ${existingCollection.name}.` : ''}`);
    if (existing?.url) {
      openExistingButton.hidden = false;
      openExistingButton.onclick = () => chrome.tabs.create({ url: existing.url });
    }
  } else {
    showStatus(result?.message || 'LinkVault could not save this page.', true);
  }

  isSaving = false;
  customUrlInput.disabled = false;
  collectionSelect.disabled = false;
  updateSaveTarget();
}

function showStatus(message, isError = false) {
  statusElement.textContent = message;
  statusElement.classList.toggle('error', isError);
  statusElement.hidden = false;
}

function sendMessage(message) {
  return chrome.runtime.sendMessage(message).catch(() => ({
    ok: false,
    message: 'Could not connect to the LinkVault extension service. Try reopening the popup.',
  }));
}
