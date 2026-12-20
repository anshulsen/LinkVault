import { isIP } from 'node:net';

const CLERK_FRONTEND_API_ORIGIN = 'https://frontend-api.clerk.dev';
const CLERK_PATH_QUERY_PARAMETER = '__linkvault_clerk_path';
const AUTO_DECOMPRESSED_ENCODINGS = new Set(['br', 'deflate', 'gzip']);
const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'proxy-connection',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
]);
const RESPONSE_HOP_BY_HOP_HEADERS = new Set(
  [...HOP_BY_HOP_HEADERS].filter((name) => name !== 'host' && name !== 'content-length'),
);

function jsonError(status, message) {
  return Response.json({ error: message }, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function getProxyConfiguration(env) {
  const secretKey = env.CLERK_SECRET_KEY?.trim();
  const proxyUrlValue = env.CLERK_PROXY_URL?.trim();
  if (!secretKey || !proxyUrlValue) return null;

  try {
    const proxyUrl = new URL(proxyUrlValue);
    if (
      proxyUrl.protocol !== 'https:'
      || proxyUrl.username
      || proxyUrl.password
      || proxyUrl.search
      || proxyUrl.hash
      || !['/__clerk', '/__clerk/'].includes(proxyUrl.pathname)
    ) {
      return null;
    }

    return {
      secretKey,
      proxyUrl: `${proxyUrl.origin}/__clerk`,
    };
  } catch {
    return null;
  }
}

function getClientIp(headers) {
  // Vercel overwrites x-forwarded-for with the connecting client's public IP.
  // Only use its first value; never trust a client-appended address later in the list.
  const firstAddress = headers.get('x-forwarded-for')?.split(',', 1)[0]?.trim();
  return firstAddress && isIP(firstAddress) ? firstAddress : null;
}

function getClerkPath(url) {
  const entries = [...url.searchParams.entries()];
  const pathEntryIndex = entries.findIndex(([key]) => key === CLERK_PATH_QUERY_PARAMETER);
  if (pathEntryIndex < 0) return null;

  const [, capturedPath] = entries[pathEntryIndex];
  if (/[?#\\\u0000-\u001f\u007f]/.test(capturedPath)) return null;

  const clerkPath = capturedPath.startsWith('/') ? capturedPath : `/${capturedPath}`;
  if (clerkPath.startsWith('//')) return null;

  entries.splice(pathEntryIndex, 1);
  return { clerkPath, queryEntries: entries };
}

function makeForwardHeaders(requestHeaders, { secretKey, proxyUrl, clientIp }) {
  const headers = new Headers();
  const connectionTokens = (requestHeaders.get('connection') || '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  const excludedHeaders = new Set([...HOP_BY_HOP_HEADERS, ...connectionTokens]);

  for (const [name, value] of requestHeaders) {
    if (!excludedHeaders.has(name.toLowerCase())) headers.append(name, value);
  }

  headers.set('Clerk-Proxy-Url', proxyUrl);
  headers.set('Clerk-Secret-Key', secretKey);
  headers.set('X-Forwarded-For', clientIp);
  return headers;
}

function makeResponseHeaders(upstreamResponse, proxyUrl, bodyWasDecompressed) {
  const headers = new Headers();
  const connectionTokens = (upstreamResponse.headers.get('connection') || '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  const excludedHeaders = new Set([...RESPONSE_HOP_BY_HOP_HEADERS, ...connectionTokens]);
  if (bodyWasDecompressed) {
    excludedHeaders.add('content-encoding');
    excludedHeaders.add('content-length');
  }

  for (const [name, value] of upstreamResponse.headers) {
    if (name.toLowerCase() !== 'set-cookie' && !excludedHeaders.has(name.toLowerCase())) {
      headers.append(name, value);
    }
  }

  if (!excludedHeaders.has('set-cookie')) {
    const cookies = upstreamResponse.headers.getSetCookie?.();
    if (cookies?.length) {
      for (const cookie of cookies) headers.append('Set-Cookie', cookie);
    } else {
      const cookie = upstreamResponse.headers.get('set-cookie');
      if (cookie) headers.append('Set-Cookie', cookie);
    }
  }

  const location = headers.get('location');
  if (location) {
    try {
      const destination = new URL(location, CLERK_FRONTEND_API_ORIGIN);
      if (destination.origin === CLERK_FRONTEND_API_ORIGIN) {
        headers.set(
          'Location',
          `${proxyUrl}${destination.pathname}${destination.search}${destination.hash}`,
        );
      }
    } catch {
      // Keep a malformed upstream Location unchanged; it cannot alter the fixed proxy target.
    }
  }

  return headers;
}

export async function proxyClerkRequest(request, {
  env = process.env,
  fetchImpl = globalThis.fetch,
} = {}) {
  const configuration = getProxyConfiguration(env);
  if (!configuration) return jsonError(503, 'Clerk proxy is not configured.');

  const clientIp = getClientIp(request.headers);
  if (!clientIp) return jsonError(503, 'Client IP forwarding is unavailable.');

  const incomingUrl = new URL(request.url);
  const path = getClerkPath(incomingUrl);
  if (!path) return jsonError(400, 'Invalid Clerk proxy request path.');

  let upstreamUrl;
  try {
    upstreamUrl = new URL(path.clerkPath, CLERK_FRONTEND_API_ORIGIN);
  } catch {
    return jsonError(400, 'Invalid Clerk proxy request path.');
  }
  if (upstreamUrl.origin !== CLERK_FRONTEND_API_ORIGIN) {
    return jsonError(400, 'Invalid Clerk proxy request path.');
  }
  upstreamUrl.search = new URLSearchParams(path.queryEntries).toString();

  const init = {
    method: request.method,
    headers: makeForwardHeaders(request.headers, {
      ...configuration,
      clientIp,
    }),
    redirect: 'manual',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD' && request.body !== null) {
    init.body = await request.arrayBuffer();
  }

  let upstreamResponse;
  try {
    upstreamResponse = await fetchImpl(upstreamUrl, init);
  } catch {
    return jsonError(502, 'Could not connect to the Clerk Frontend API.');
  }

  const responseHasNoBody = request.method === 'HEAD'
    || [204, 205, 304].includes(upstreamResponse.status)
    || upstreamResponse.body === null;
  const bodyWasDecompressed = !responseHasNoBody
    && AUTO_DECOMPRESSED_ENCODINGS.has(
      upstreamResponse.headers.get('content-encoding')?.trim().toLowerCase(),
    );
  const body = responseHasNoBody ? null : upstreamResponse.body;
  return new Response(body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: makeResponseHeaders(
      upstreamResponse,
      configuration.proxyUrl,
      bodyWasDecompressed,
    ),
  });
}
