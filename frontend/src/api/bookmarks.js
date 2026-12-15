import { apiRequest } from './client.js';

export function listBookmarks({
  page = 0,
  size = 20,
  q,
  collectionId,
  favorite,
  tagIds = [],
  signal,
} = {}) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (q?.trim()) params.set('q', q.trim());
  if (collectionId) params.set('collectionId', collectionId);
  if (favorite !== undefined && favorite !== null && favorite !== '') {
    params.set('favorite', String(favorite));
  }
  [...new Set(tagIds)].forEach((id) => params.append('tagIds', id));
  return apiRequest(`/api/bookmarks?${params}`, { signal });
}

export function getBookmark(id) {
  return apiRequest(`/api/bookmarks/${encodeURIComponent(id)}`);
}

export function createBookmark(bookmark) {
  return apiRequest('/api/bookmarks', {
    method: 'POST',
    body: JSON.stringify(bookmark),
  });
}

export function updateBookmark(id, bookmark) {
  return apiRequest(`/api/bookmarks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(bookmark),
  });
}

export function deleteBookmark(id) {
  return apiRequest(`/api/bookmarks/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
