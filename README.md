# LinkVault

**Capture → Organize → Retrieve → Revisit.**

LinkVault helps you save useful pages and keep them organized in one personal bookmark library. Add links from the dashboard or the Chrome/Edge extension, then find them again with collections, search, and filters.

## Features

- Save, edit, and revisit bookmarks
- Automatically extract page metadata
- Organize bookmarks into collections or Inbox
- Search and filter by collection, favorite, or tag
- Mark bookmarks as favorites
- Capture current pages, pasted links, or right-clicked links with the browser extension

## Tech stack

Java 21 · Spring Boot · PostgreSQL · Flyway · React · Vite · Tailwind CSS · Chrome/Edge Manifest V3

## Getting started

Requires JDK 21, Maven, Node.js 22+, npm, and a local PostgreSQL database. Configure the backend's local database password before starting it.

```powershell
# Terminal 1: start the backend
cd backend
mvn spring-boot:run

# Terminal 2: start the dashboard
cd frontend
npm ci
npm run dev
```

Open the Vite URL shown in the terminal. The browser extension can be loaded unpacked from `browser-extension/` in Chrome or Edge.

## License

No license has been selected yet.
