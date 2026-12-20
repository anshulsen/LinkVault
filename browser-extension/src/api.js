import { API_ORIGIN } from './config.js';

export const LINKVAULT_API_ORIGIN = API_ORIGIN;
export const DUPLICATE_CODE = 'duplicate_bookmark';

export class LinkVaultApiError extends Error {
  constructor(message, { status = 0, problem = null } = {}) {
    super(message);
    this.name = 'LinkVaultApiError';
    this.status = status;
    this.problem = problem;
  }
}

export async function fetchCollections(fetchImpl = fetch, token = null) {
  const firstPage = await requestJson(
    `${LINKVAULT_API_ORIGIN}/api/collections?page=0&size=100`,
    fetchImpl,
    {},
    token,
  );
  const collections = [...(firstPage?.items || [])];

  for (let page = 1; page < (firstPage?.totalPages || 0); page += 1) {
    const nextPage = await requestJson(
      `${LINKVAULT_API_ORIGIN}/api/collections?page=${page}&size=100`,
      fetchImpl,
      {},
      token,
    );
    collections.push(...(nextPage?.items || []));
  }

  return collections;
}

export async function saveBookmark({ url, collectionId = null }, fetchImpl = fetch, token = null) {
  const body = { url };
  if (collectionId) body.collectionId = collectionId;

  return requestJson(`${LINKVAULT_API_ORIGIN}/api/bookmarks`, fetchImpl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, token);
}

async function requestJson(url, fetchImpl, options = {}, token = null) {
  let response;
  try {
    const headers = new Headers(options.headers || {});
    if (token) headers.set('Authorization', `Bearer ${token}`);
    response = await fetchImpl(url, { ...options, headers });
  } catch {
    throw new LinkVaultApiError('Could not connect to LinkVault. Check your connection and try again.');
  }

  const problem = await response.json().catch(() => null);
  if (!response.ok) {
    const authExpired = response.status === 401;
    throw new LinkVaultApiError(
      authExpired
        ? 'Your LinkVault session has expired. Sign in again to continue.'
        : problem?.detail || `LinkVault could not complete the request (${response.status}).`,
      { status: response.status, problem: { ...problem, authExpired } },
    );
  }

  return problem;
}
