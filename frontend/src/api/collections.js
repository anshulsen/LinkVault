import { apiRequest } from './client.js';

const COLLECTION_PAGE_SIZE = 100;

export async function listAllCollections() {
  const firstPage = await getCollectionPage(0);
  const collections = [...firstPage.items];

  for (let page = 1; page < firstPage.totalPages; page += 1) {
    const nextPage = await getCollectionPage(page);
    collections.push(...nextPage.items);
  }

  return collections;
}

function getCollectionPage(page) {
  const params = new URLSearchParams({ page: String(page), size: String(COLLECTION_PAGE_SIZE) });
  return apiRequest(`/api/collections?${params}`);
}

export function createCollection(collection) {
  return apiRequest('/api/collections', {
    method: 'POST',
    body: JSON.stringify(collection),
  });
}

export function updateCollection(id, collection) {
  return apiRequest(`/api/collections/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(collection),
  });
}

export function deleteCollection(id) {
  return apiRequest(`/api/collections/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
