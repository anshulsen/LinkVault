# LinkVault Browser Extension Privacy Summary

The full LinkVault privacy policy is available at [linkvault-beta-tawny.vercel.app/privacy](https://linkvault-beta-tawny.vercel.app/privacy). This summary describes the browser extension's current behavior.

**Last updated:** December 20, 2026

## Information the extension handles

When you open the popup, the extension reads the active tab's title and URL to show a preview. It does not crawl tabs or collect browsing history. A context-menu save uses the page or link you selected. The extension sends the selected URL and collection choice to the LinkVault API only when you choose to save; it does not send the page title from the active tab.

When a bookmark is saved, the backend may request the URL to retrieve page metadata such as its title, description, site name, or preview image. Clerk handles sign-in and session information. The API uses a Clerk session token to associate the bookmark with your account.

The extension stores the last-selected collection, a duplicate-notification target, and your theme preference in browser storage. Clerk may use browser storage or cookies to maintain your session. The extension's production API is hosted on Microsoft Azure; bookmark data is stored in Supabase-hosted PostgreSQL. The website is hosted by Vercel.

## Your choices and data controls

Saving a page or link is initiated by you. You can sign out, change the extension theme, and manage saved bookmarks through the website. Deleting a collection preserves its bookmarks and moves them to Inbox. The app does not currently provide account-wide deletion, and no fixed retention period is published. Removing the extension does not delete bookmarks already saved to your LinkVault account.

## Contact

For general privacy questions, use the [LinkVault project issue tracker](https://github.com/anshulsen/LinkVault/issues). GitHub issues are public; do not include account details, saved URLs, session tokens, or other private information. A dedicated private security-reporting contact has not yet been confirmed. Do not post vulnerability details in a public issue.
