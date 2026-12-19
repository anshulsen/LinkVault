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
- A local-only Chrome/Edge extension provides quick browser capture through the existing REST API; it does not add a separate bookmark storage path.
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
WhatsApp, Telegram, AI categorization/summaries, public registration, subscriptions, complex analytics, microservices and offline-first synchronization. Do not implement these unless requested later.

## Preferred stack
- Backend: Java 21, Spring Boot 4.2.0, Spring Data JPA, and Actuator health probes
- Database: PostgreSQL with Flyway migrations
- Metadata extraction: Jsoup and Apache HttpClient 5 with SSRF protections
- Frontend: React 18, Vite, and Tailwind CSS
- Browser client: Chrome/Edge Manifest V3 extension
- API: REST
- CI: GitHub Actions; Docker image build is currently validation-only

Use compatible supported versions. Inspect the existing project before adding dependencies or changing versions.

## Current implementation and deployment status
- The backend, React dashboard, and local-only Chrome/Edge extension are implemented. The extension calls the existing unauthenticated REST API at `http://localhost:8080` and does not provide a cloud-authenticated client.
- Global duplicate prevention is implemented across POST and PUT with shared URL identity normalization, SHA-256 fingerprints, and a database uniqueness constraint. Flyway V5 reports existing URL collisions and does not delete or merge bookmarks.
- Spring profiles: `local` preserves the existing local PostgreSQL defaults and `ddl-auto=update`; `cloud` requires externally supplied datasource settings, uses PostgreSQL TLS, Flyway, and `ddl-auto=validate`.
- Supabase PostgreSQL 17.12 has Flyway V1–V5 applied. Cloud-profile Hibernate validation and basic API smoke tests have been verified. No local data migration has been performed.
- Deployment direction: React on Vercel; backend on Linux Azure App Service using Java SE 21; Supabase hosts PostgreSQL. Docker and ACR are not the selected App Service deployment route. No Azure or Vercel deployment has been completed.
- The planned App Service manual deployment package is a ZIP with `app.jar` at its root, started with the cloud profile and schema validation. The package has not yet been created.
- GitHub Actions currently runs backend tests using disposable PostgreSQL, frontend tests/build, and browser-extension tests, then builds a Docker image. It does not push or deploy. Do not change its behavior without approval.
- Clerk authentication and multi-user authorization are pending. The API is unauthenticated and must not be exposed publicly until authentication, authorization, and deployment-appropriate CORS protections are implemented.

## Completed milestones and verified checks
- M10.1: browser extension capture, collection selection, custom URL input, duplicate feedback, and global duplicate prevention.
- M11: multi-platform architecture audit; Android and Windows clients remain roadmap items, not implemented clients.
- M12.1: local/cloud datasource profiles and test-only PostgreSQL datasource isolation.
- M12 deployment foundation: Dockerfile, Actuator health/readiness endpoints, and GitHub Actions CI workflow.
- Recorded backend verification: a run with PostgreSQL integration enabled passed all 112 tests with no skips; the latest standard run passed 102 tests and skipped the 10 opt-in PostgreSQL integration tests. The latest frontend run passed 25 tests and the extension had 12 passing tests. This workspace validation does not exercise Supabase or perform any deployment.

## Remaining work
1. Complete repository documentation and hygiene review; keep the local M11 architecture PDF excluded from Git.
2. Create and review the App Service `app.jar` ZIP package, then deploy only after explicit approval.
3. Design and approve a ZIP-based Azure App Service CI/CD workflow separately; current CI must remain non-deploying.
4. Implement Clerk authentication, authorization, and secure cross-origin configuration before exposing any API publicly.
5. Deploy the frontend to Vercel and implement authenticated Android/Windows clients only after their architecture is approved.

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
- Bookmark duplicate identity is shared by POST and PUT: lowercase scheme and
  hostname, remove default HTTP(S) ports, and equate an absent root path with
  `/`. Preserve non-root trailing slashes, query strings (including order and
  repeats), and fragments. Persist a canonical identity and SHA-256 fingerprint;
  a unique database index is the concurrency backstop. A migration must report
  collisions with bookmark IDs and URLs and never delete or merge user data.
- The Manifest V3 extension calls the existing backend through the extension
  service worker and requests host access only to `http://localhost:8080/*`.
  The backend remains unauthenticated and must not be exposed publicly.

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
