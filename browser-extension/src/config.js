const apiValue = typeof process === 'undefined' ? '' : process.env.LINKVAULT_API_ORIGIN;
const webValue = typeof process === 'undefined' ? '' : process.env.LINKVAULT_WEB_ORIGIN;
const clerkKeyValue = typeof process === 'undefined' ? '' : process.env.CLERK_PUBLISHABLE_KEY;
const clerkApiValue = typeof process === 'undefined' ? '' : process.env.CLERK_FRONTEND_API;

function normalizeOrigin(value, fallback = '') {
  try {
    const origin = new URL(value || fallback);
    const localHttp = origin.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(origin.hostname);
    if (origin.protocol !== 'https:' && !localHttp) return '';
    return origin.origin;
  } catch {
    return '';
  }
}

export const API_ORIGIN = normalizeOrigin(apiValue, 'http://localhost:8080');
export const WEB_APP_ORIGIN = normalizeOrigin(webValue);
export const CLERK_PUBLISHABLE_KEY = clerkKeyValue || '';
export const CLERK_FRONTEND_API = normalizeOrigin(clerkApiValue);
