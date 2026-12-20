// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { proxyClerkRequest } from './clerkProxy.js';

const proxyEnvironment = {
  CLERK_SECRET_KEY: 'sk_live_test_secret',
  CLERK_PROXY_URL: 'https://linkvault-beta-tawny.vercel.app/__clerk',
};

function makeRequest({
  method = 'GET',
  url = 'https://linkvault-beta-tawny.vercel.app/api/clerk-proxy?__linkvault_clerk_path=%2Fnpm%2F%40clerk%2Fclerk-js%2Findex.js',
  headers = {},
  body,
} = {}) {
  return new Request(url, {
    method,
    headers: {
      'x-forwarded-for': '203.0.113.7, 198.51.100.8',
      ...headers,
    },
    ...(body === undefined ? {} : { body }),
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Clerk Frontend API proxy', () => {
  it('forwards URL, method, query, body, and client headers with trusted proxy headers', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('Clerk response', { status: 200 }));
    const request = makeRequest({
      method: 'POST',
      url: 'https://linkvault-beta-tawny.vercel.app/api/clerk-proxy'
        + '?__linkvault_clerk_path=v1%2Fclient&__linkvault_clerk_path=client-value'
        + '&redirect_url=%2Fhome&redirect_url=%2Fcollections',
      headers: {
        Authorization: 'Bearer client-session-token',
        Cookie: '__client_uat=browser-cookie',
        Origin: 'https://linkvault-beta-tawny.vercel.app',
        'Clerk-Proxy-Url': 'https://attacker.example/__clerk',
        'Clerk-Secret-Key': 'sk_live_client-supplied',
        'X-Forwarded-For': '192.0.2.44, 192.0.2.45',
        Connection: 'x-remove-me',
        'X-Remove-Me': 'connection-specific',
      },
      body: '{"operation":"sign-in"}',
    });

    const response = await proxyClerkRequest(request, {
      env: proxyEnvironment,
      fetchImpl,
    });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('Clerk response');
    expect(fetchImpl).toHaveBeenCalledOnce();

    const [target, init] = fetchImpl.mock.calls[0];
    const targetUrl = new URL(target);
    expect(targetUrl.origin).toBe('https://frontend-api.clerk.dev');
    expect(targetUrl.pathname).toBe('/v1/client');
    expect(targetUrl.searchParams.getAll('redirect_url')).toEqual(['/home', '/collections']);
    expect(targetUrl.searchParams.getAll('__linkvault_clerk_path')).toEqual(['client-value']);
    expect(init.method).toBe('POST');
    expect(Buffer.from(init.body).toString()).toBe('{"operation":"sign-in"}');
    expect(init.redirect).toBe('manual');
    expect(init.headers.get('Authorization')).toBe('Bearer client-session-token');
    expect(init.headers.get('Cookie')).toBe('__client_uat=browser-cookie');
    expect(init.headers.get('Origin')).toBe('https://linkvault-beta-tawny.vercel.app');
    expect(init.headers.get('Clerk-Proxy-Url')).toBe(proxyEnvironment.CLERK_PROXY_URL);
    expect(init.headers.get('Clerk-Secret-Key')).toBe(proxyEnvironment.CLERK_SECRET_KEY);
    expect(init.headers.get('X-Forwarded-For')).toBe('203.0.113.7');
    expect(init.headers.has('x-remove-me')).toBe(false);
  });

  it('supports the bare proxy path and forwards Clerk requests to the API root', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('Clerk root'));
    const request = makeRequest({
      url: 'https://linkvault-beta-tawny.vercel.app/api/clerk-proxy?__linkvault_clerk_path=%2F',
    });

    const response = await proxyClerkRequest(request, {
      env: proxyEnvironment,
      fetchImpl,
    });

    expect(response.status).toBe(200);
    expect(new URL(fetchImpl.mock.calls[0][0]).pathname).toBe('/');
  });

  it('removes stale compression headers and rewrites compressed Clerk redirects', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('decoded redirect body', {
      status: 302,
      headers: {
        Location: 'https://frontend-api.clerk.dev/v1/client/handshake?redirect_url=%2Fhome',
        'Content-Type': 'text/plain',
        'Content-Encoding': 'br',
        'Content-Length': '86237',
      },
    }));

    const response = await proxyClerkRequest(makeRequest(), {
      env: proxyEnvironment,
      fetchImpl,
    });

    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe(
      'https://linkvault-beta-tawny.vercel.app/__clerk/v1/client/handshake?redirect_url=%2Fhome',
    );
    expect(response.headers.has('Content-Encoding')).toBe(false);
    expect(response.headers.has('Content-Length')).toBe(false);
    expect(response.headers.get('Content-Type')).toBe('text/plain');
    expect(await response.text()).toBe('decoded redirect body');
  });

  it('removes Brotli encoding and length headers from the decoded upstream body', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('decoded Clerk JavaScript', {
      status: 200,
      headers: {
        'Content-Type': 'application/javascript',
        'Content-Encoding': 'br',
        'Content-Length': '86237',
        'Cache-Control': 'public, max-age=60',
        ETag: '"clerk-js"',
      },
    }));

    const response = await proxyClerkRequest(makeRequest(), {
      env: proxyEnvironment,
      fetchImpl,
    });

    expect(response.status).toBe(200);
    expect(response.headers.has('Content-Encoding')).toBe(false);
    expect(response.headers.has('Content-Length')).toBe(false);
    expect(response.headers.get('Content-Type')).toBe('application/javascript');
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=60');
    expect(response.headers.get('ETag')).toBe('"clerk-js"');
    expect(await response.text()).toBe('decoded Clerk JavaScript');
  });

  it('preserves representation encoding and length metadata for HEAD responses', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, {
      status: 200,
      headers: {
        'Content-Type': 'application/javascript',
        'Content-Encoding': 'br',
        'Content-Length': '86237',
      },
    }));

    const response = await proxyClerkRequest(makeRequest({ method: 'HEAD' }), {
      env: proxyEnvironment,
      fetchImpl,
    });

    expect(response.status).toBe(200);
    expect(response.body).toBeNull();
    expect(response.headers.get('Content-Encoding')).toBe('br');
    expect(response.headers.get('Content-Length')).toBe('86237');
    expect(fetchImpl.mock.calls[0][1].method).toBe('HEAD');
  });

  it('passes Clerk error responses through without changing their status or body', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{"errors":["rate limited"]}', {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    }));

    const response = await proxyClerkRequest(makeRequest(), {
      env: proxyEnvironment,
      fetchImpl,
    });

    expect(response.status).toBe(429);
    expect(response.headers.get('Content-Type')).toBe('application/json');
    expect(await response.text()).toBe('{"errors":["rate limited"]}');
  });

  it.each([
    ['secret key', { CLERK_PROXY_URL: proxyEnvironment.CLERK_PROXY_URL }],
    ['proxy URL', { CLERK_SECRET_KEY: proxyEnvironment.CLERK_SECRET_KEY }],
  ])('fails closed when the %s is missing', async (_setting, env) => {
    const fetchImpl = vi.fn();
    const response = await proxyClerkRequest(makeRequest(), { env, fetchImpl });

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'Clerk proxy is not configured.' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('fails closed when Vercel does not provide a valid client IP', async () => {
    const fetchImpl = vi.fn();
    const response = await proxyClerkRequest(makeRequest({
      headers: { 'x-forwarded-for': 'not-an-ip, 203.0.113.7' },
    }), {
      env: proxyEnvironment,
      fetchImpl,
    });

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'Client IP forwarding is unavailable.' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns a sanitized gateway error when Clerk cannot be reached', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('upstream included sk_live_test_secret'));
    const response = await proxyClerkRequest(makeRequest(), {
      env: proxyEnvironment,
      fetchImpl,
    });

    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain(proxyEnvironment.CLERK_SECRET_KEY);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });
});
