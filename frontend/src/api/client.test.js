import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, setAuthTokenProvider } from './client.js';

afterEach(() => {
  setAuthTokenProvider(null);
  vi.unstubAllGlobals();
});

describe('apiRequest authentication', () => {
  it('attaches the current Clerk session token as a Bearer header', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ items: [] }),
    });
    const getToken = vi.fn().mockResolvedValue('clerk-session-jwt');
    setAuthTokenProvider(getToken);
    vi.stubGlobal('fetch', fetchMock);

    await apiRequest('/api/bookmarks');

    expect(getToken).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization'))
      .toBe('Bearer clerk-session-jwt');
  });

  it('does not send an unauthenticated request when token retrieval fails', async () => {
    const fetchMock = vi.fn();
    setAuthTokenProvider(vi.fn().mockRejectedValue(new Error('session unavailable')));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/api/bookmarks'))
      .rejects.toThrow('Could not retrieve your session token. Please sign in again.');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
