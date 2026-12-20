# LinkVault Chrome extension

The MV3 extension saves the active HTTP(S) page or a pasted link to the signed-in user's LinkVault library. It supports Inbox and collections, keeps duplicate detection, and retains context-menu saves.

## Production authentication

The backend expects Clerk bearer JWTs and scopes records by the token subject. The extension uses Clerk's official Chrome Extension client with Sync Host so the existing LinkVault web sign-in methods remain available (including providers that cannot authenticate directly in an extension popup).

1. Copy `.env.production.example` to `.env.production` and fill in the exact public origins and Clerk **production publishable key** from the production Clerk instance. These values are public and are bundled into the extension. Never add `CLERK_SECRET_KEY`, database passwords, or other credentials.
2. Enable Clerk's Native API for the production instance if required by the extension configuration.
3. Build a production package with `npm run package:production`. The build rejects localhost and requires HTTPS origins and a `pk_live_` key. The ZIP contains only the generated extension files, with `manifest.json` at its root.
4. Before relying on Sync Host, register the extension's final stable ID in the Clerk instance's allowed origins. The ID is only available after registering the package in the Chrome Web Store dashboard. Keep a consistent CRX key/ID for future releases.
5. Test from an unpacked production build with real Clerk login and the deployed backend. Verify collections, saves, duplicate behavior, session expiry, context-menu saves, and all three themes.

`LINKVAULT_API_ORIGIN` must be the actual Azure App Service origin, not an assumed app-name hostname. The Azure resource can have a unique hostname or custom domain. `LINKVAULT_WEB_ORIGIN` is both the existing sign-in page origin and the Clerk Sync Host: Clerk sets the sync cookies on the web app's origin. The extension also needs the Clerk Frontend API origin for Clerk requests. Chrome host permissions apply to each configured origin as a whole (not just `/api/*`).

The worker obtains a fresh Clerk token for each API operation and keeps the bearer token out of popup messages. A missing session or HTTP 401 is surfaced as a sign-in/expired-session prompt. Existing URL validation and duplicate-bookmark handling are retained.

## Development and build

- `npm test` runs the Node test suite.
- `npm run build` creates a development build in `dist/`. It defaults to `http://localhost:8080`; optional development Clerk settings go in `.env.development`.
- `npm run build:production` validates production settings and creates `dist/`.
- `npm run package:production` creates `artifacts/linkvault-chrome-extension-v1.0.0.zip` from `dist/`.

Generated build output is not committed. Do not upload a development build or a production build made with placeholder values.

## Permissions

- `activeTab`: read the current page title and URL only after the user invokes the extension.
- `contextMenus`: offer explicit “Save page/link to LinkVault” actions.
- `storage`: retain the last collection and pending duplicate-notification target.
- `notifications`: report context-menu save, duplicate, and error results.
- `cookies`: required by Clerk Sync Host for authentication synchronization.
- Host permissions are generated at build time for the backend API, LinkVault web Sync Host, and Clerk Frontend API origins. There is no `<all_urls>` permission or content script.

If the backend rejects extension preflight requests, add the final `chrome-extension://<extension-id>` origin to `LINKVAULT_CORS_ALLOWED_ORIGINS` on the backend, alongside the web app origin, then retest from Chrome. Do not use wildcard CORS origins.

## Chrome Web Store

See [`STORE_LISTING.md`](./STORE_LISTING.md) for prepared listing copy, assets, data disclosures, and the submission checklist. A final production release still needs real screenshots, public privacy-policy URL, exact production configuration, and Clerk Dashboard setup for the stable extension ID.
