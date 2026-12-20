# LinkVault Browser Extension Privacy Notice (Draft)

> Draft for review. Before publishing, replace the contact placeholder, verify the production service names and retention practices, and host this notice at a stable public URL for the Chrome Web Store listing.

**Last updated:** [publication date]

## Information the extension handles

When you open the extension, it reads the active tab's title and URL so it can show the page you may save. It does not crawl tabs or collect browsing history. If you choose a context-menu action, it uses the page or link you selected. If you paste a URL, it uses that URL instead.

When you choose **Save bookmark**, the extension sends the selected URL and optional collection ID to the LinkVault API with a Clerk session token. LinkVault stores the bookmark in the signed-in account and may retrieve page metadata as part of its existing bookmark service. The extension does not send a page to LinkVault merely because you visit it.

Clerk handles authentication and the extension's synchronized session. The Clerk client may store the session data needed to keep you signed in. The extension stores the last-selected collection and notification target locally. Your Light / Dark / System preference is stored in extension-local browser storage.

## How information is used and shared

- LinkVault uses the selected link to create and organize your bookmark and to detect duplicates.
- Clerk processes authentication and session data so LinkVault can identify your account.
- The LinkVault backend and its configured database/hosting providers process and store bookmark data to provide the service.
- The extension source currently includes no advertising or analytics SDK.

Do not publish this section unchanged until the production backend, hosting, database, and Clerk service details are confirmed and named in the public policy.

## Choices and controls

Saving is initiated by you from the popup or a context-menu action. You can choose Inbox or a collection, sign out, and change the extension's theme. Bookmark management and deletion are available through LinkVault. Removing the extension clears its local extension data; it does not delete bookmarks already saved to your LinkVault account.

## Security and retention

API requests in production use HTTPS and Clerk bearer tokens. The extension does not contain a Clerk secret key, database credential, or backend credential. Bookmark retention and account deletion are governed by LinkVault's account and data policies; link those policies here once they are published.

## Contact

For privacy questions, contact: **[add a monitored LinkVault support/privacy email]**.
