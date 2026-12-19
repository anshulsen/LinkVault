export const LINKVAULT_API_ORIGIN = 'http://localhost:8080';
export const DUPLICATE_CODE = 'duplicate_bookmark';

export class LinkVaultApiError extends Error {
  constructor(message, { status = 0, problem = null } = {}) {
    super(message);
    this.name = 'LinkVaultApiError';
    this.status = status;
    this.problem = problem;
  }
}

export async function fetchCollections(fetchImpl = fetch) {
  const firstPage = await requestJson(
    `${LINKVAULT_API_ORIGIN}/api/collections?page=0&size=100`,
    fetchImpl,
  );
  const collections = [...(firstPage?.items || [])];

  for (let page = 1; page < (firstPage?.totalPages || 0); page += 1) {
    const nextPage = await requestJson(
      `${LINKVAULT_API_ORIGIN}/api/collections?page=${page}&size=100`,
      fetchImpl,
    );
    collections.push(...(nextPage?.items || []));
  }

  return collections;
}

export async function saveBookmark({ url, collectionId = null }, fetchImpl = fetch) {
  const body = { url };
  if (collectionId) body.collectionId = collectionId;

  return requestJson(`${LINKVAULT_API_ORIGIN}/api/bookmarks`, fetchImpl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function requestJson(url, fetchImpl, options = {}) {
  let response;
  try {
    response = await fetchImpl(url, options);
  } catch {
    throw new LinkVaultApiError('Could not connect to LinkVault. Check that the local backend is running.');
  }

  const problem = await response.json().catch(() => null);
  if (!response.ok) {
    throw new LinkVaultApiError(
      problem?.detail || `LinkVault could not complete the request (${response.status}).`,
      { status: response.status, problem },
    );
  }

  return problem;
}
