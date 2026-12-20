import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, setAuthTokenProvider } from './client.js';

afterEach(() => {
  setAuthTokenProvider(null);
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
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

  it('preserves HTTP 404 responses as API errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      status: 404,
      ok: false,
      json: async () => ({ detail: 'Bookmark not found' }),
    }));

    await expect(apiRequest('/api/bookmarks/missing')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      message: 'Bookmark not found',
    });
  });

  it('uses HTTPS when the configured API host has no scheme', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'linkvault-api.example.com');
    vi.resetModules();
    const { apiRequest: request } = await import('./client.js');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ items: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await request('/api/bookmarks');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://linkvault-api.example.com/api/bookmarks',
      expect.any(Object),
    );
  });
});
