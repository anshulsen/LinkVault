# Chrome Web Store listing preparation

## Listing copy

**Name:** LinkVault — Save bookmarks

**Short description (132 characters max):**

> Save the page or link you're viewing to LinkVault. Choose a collection, skip duplicates, and keep your library close.

**Detailed description:**

> Keep useful pages in your LinkVault library. Click the extension to save the current page or paste a link, then choose Inbox or a collection. Sign in with your LinkVault account to save bookmarks to your personal library. Duplicate links are detected, and you can open an already-saved page straight from the popup. The extension reads the page you choose to save; it does not scan your browsing history.
>
> Choose Light, Dark, or System appearance to match your preference.

**Suggested category:** Productivity

**Language:** English

## Assets

- **Store icon:** `icon-128.png` is included in the package and is declared in the manifest. Confirm it remains a 128 × 128 PNG before upload.
- **Screenshots:** at least one is required; submit up to five. Capture the final production extension in Chrome at **1280 × 800** or **640 × 400**. Suggested set:
  1. Popup showing the active page, collection picker, and save action.
  2. Dark theme with the saved confirmation.
  3. Duplicate-bookmark state with the “Open saved page” action.
  4. Sign-in connection state and account identity (use a test account with no personal data).
- **Optional promotional assets:** small tile 440 × 280 PNG/JPEG; marquee tile 1400 × 560 PNG/JPEG; optional YouTube demo.
- Store screenshots must be captured from the actual finished extension. The repository does not contain browser screenshots or promotional artwork yet.

## Purpose and privacy fields

Suggested single-purpose statement:

> Save a page or link the user explicitly chooses to the user's LinkVault bookmark library.

Review the actual shipped behavior before certifying these declarations:

- The extension reads the active tab's title and URL when the user opens the popup; it does not enumerate or upload browsing history.
- On an explicit save, the extension sends the selected URL and optional collection ID to the LinkVault API. The title from the active tab is shown locally and is not sent in the extension request. The backend may request the saved URL to extract page metadata.
- Clerk handles sign-in and session synchronization. The extension uses a session token to authorize requests; do not collect or transmit Clerk secret keys.
- The selected collection ID and duplicate-notification target are stored locally through `chrome.storage.local`. Theme preference is stored in extension-local `localStorage`.
- The public privacy policy is hosted at https://linkvault-beta-tawny.vercel.app/privacy and names Vercel, Microsoft Azure, Supabase, and Clerk. It describes current deletion controls and the absence of a published retention period.
- No analytics or advertising code is present in the extension source at this time.

Chrome Web Store disclosures and the public privacy policy must match the exact release behavior. Confirm the deployed policy URL, Vercel analytics settings, and a private security-reporting contact before certifying data-use boxes.

## Permission justifications

- `activeTab`: read the current tab's title and URL after the user opens the popup or invokes a save action.
- `contextMenus`: add explicit page and link save actions requested by the user.
- `storage`: retain the last-used collection and a duplicate target while a notification is open.
- `notifications`: report background/context-menu save outcomes and let the user open an existing duplicate.
- `cookies`: Clerk Sync Host authentication synchronization; required by Clerk's extension setup.
- Host permissions: the configured backend API, LinkVault web Sync Host, and Clerk Frontend API origins only. Chrome applies host permissions at origin scope (not path scope). The production build generates exact hosts from `.env.production`; confirm the manifest has no localhost host or broad wildcard.

## Submission checklist

- [ ] Register/verify the Chrome Web Store developer account and pay the registration fee, if not already done.
- [ ] Confirm the exact Azure API origin, Vercel web origin, Clerk production Frontend API origin, and `pk_live_` extension publishable key.
- [ ] Enable Clerk Native API for the production instance as required; configure the stable Chrome extension ID in Clerk allowed origins after the first private/draft upload.
- [ ] Keep the extension ID stable using the public CRX key returned by the Web Store dashboard; do not put a private signing key or Clerk secret in the repository or package.
- [ ] Build with `npm run package:production`; inspect the generated manifest and ZIP contents. The archive must have `manifest.json` at its root and no source maps, `.env` files, `node_modules`, or test files.
- [ ] Load and manually test the production package in Chrome with sign-in, sign-out, expired session, collection selection, save, duplicate, context-menu, offline, and theme scenarios.
- [ ] Confirm HTTPS API preflight/CORS works for the stable extension origin; if required, add that exact origin to backend CORS configuration.
- [ ] Host a public, accurate privacy policy and link it in the Web Store privacy field.
- [ ] Complete the single-purpose statement, permission justifications, data-use disclosures, developer/contact details, category, and distribution settings.
- [ ] Capture at least one required screenshot (1280 × 800 or 640 × 400); add optional promotional tiles if desired.
- [ ] Review the manifest name, version, description (maximum 132 characters), icons, and permissions before upload. Bump the version for every later package upload.
- [ ] Submit for review only after explicit release approval.
