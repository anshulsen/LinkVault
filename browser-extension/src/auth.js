import { CLERK_FRONTEND_API, CLERK_PUBLISHABLE_KEY, WEB_APP_ORIGIN } from './config.js';

export async function getFreshSessionToken() {
  if (!CLERK_PUBLISHABLE_KEY || !CLERK_FRONTEND_API || !WEB_APP_ORIGIN) return null;

  const clerkModule = await import('@clerk/chrome-extension/client');
  const createClerkClient = clerkModule.createClerkClient || clerkModule.default?.createClerkClient;
  const clerk = await createClerkClient({
    publishableKey: CLERK_PUBLISHABLE_KEY,
    syncHost: WEB_APP_ORIGIN,
    background: true,
  });
  if (!clerk.session) return null;
  return clerk.session.getToken();
}
