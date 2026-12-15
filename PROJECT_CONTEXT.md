# LinkVault — Master Project Context

## Product vision
LinkVault is a personal, cross-device bookmark and collection manager. People discover useful resources on X, Reddit, GitHub and across the web. LinkVault helps them capture, organize and retrieve those resources from phone and PC.

**Core workflow:** Capture → Organize → Collect → Retrieve.

The long-term goal is a public multi-user product. The immediate goal is a small, reliable personal MVP.

## Product decisions
- Collection-based bookmark manager.
- Users create and manage their own collections.
- Tags describe bookmarks and are separate from collections.
- AI may suggest collections later; users remain in control.
- The same library should be accessible from phone and PC.
- Prioritize fast capture, clear organization and reliable search.

## MVP features
1. Add bookmarks by URL.
2. Extract webpage title, description and domain when available.
3. Create, rename and delete collections safely.
4. Assign and move bookmarks between collections.
5. Add and remove tags.
6. Search by title, URL, description and tags.
7. Mark/unmark favorites.
8. Edit and delete bookmarks.
9. Show recently added bookmarks.
10. Responsive desktop and mobile UI.

## Out of scope initially
WhatsApp, Telegram, browser extensions, AI categorization/summaries, public registration, subscriptions, complex analytics, microservices and offline-first synchronization. Do not implement these unless requested later.

## Preferred stack
- Backend: Java 21, Spring Boot, Spring Data JPA
- Database: PostgreSQL
- Metadata extraction: Jsoup
- Frontend: React + Vite
- Styling: Tailwind CSS
- API: REST

Use compatible supported versions. Inspect the existing project before adding dependencies or changing versions.

## Architecture principles
- Modular monolith; frontend and backend remain separate.
- Thin controllers; business logic in services.
- Use request/response DTOs, not exposed persistence entities.
- Validate inputs and return consistent errors.
- Use database migrations.
- Keep secrets in environment variables, never source control.
- Treat URL fetching as untrusted: allow only HTTP(S), defend against SSRF and unsafe redirects, set timeouts and response-size limits.
- Avoid unnecessary abstractions and premature optimization.
- Bookmark search and filtering are server-side, with zero-based pagination
  stably ordered by `createdAt DESC, id DESC`.
- Search is case-insensitive substring matching across title, URL, and
  description. Collection, favorite, and tag filter groups combine with AND;
  multiple selected tags use ANY semantics.
- PostgreSQL `pg_trgm` GIN indexes support substring search. Flyway owns these
  schema changes; previously applied migrations are not edited.

## Data concepts
- Bookmark: saved URL and metadata.
- Collection: user-managed group of bookmarks.
- Tag: reusable descriptive label.
- Favorite: boolean bookmark marker.
- Resource type: optional metadata such as article, repository, tutorial or tool.

A bookmark may remain uncategorized / in an Inbox state.

## UI/UX
Minimal, calm interface inspired by modern productivity tools and bookmark managers. Prioritize fast saving, prominent search, clear collections, readable cards, useful loading/empty/error states, responsive layouts and accessible controls. Avoid visual clutter and excessive animation.

## Zed workflow
For every milestone:
1. Read this file and the relevant child prompt.
2. Inspect the workspace and existing implementation.
3. Summarize current state and assumptions.
4. Propose a small plan and files likely to change.
5. Wait for approval when requested.
6. Implement only the approved scope.
7. Run relevant builds/tests and report actual results.
8. Summarize changes, decisions, limitations and next step.

Never regenerate the whole project for a small change. Preserve working functionality. Never claim tests passed unless run.

## Definition of done
Acceptance criteria are met, relevant checks are run, known limitations are documented, and the app remains runnable.
