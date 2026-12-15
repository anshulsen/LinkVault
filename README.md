# LinkVault

LinkVault is a personal bookmark manager for saving, organizing, and finding web pages across desktop and mobile devices.

**Capture → Organize → Collect → Retrieve.**

## Current feature status

Implemented in the current workspace:

- Bookmark create, read, update, and delete through the REST API and dashboard.
- Best-effort webpage metadata extraction (title, description, domain, and Open Graph image) on create and URL-changing updates.
- Collection CRUD through the REST API; bookmarks can be in a collection or Inbox.
- Server-side search across title, URL, and description, plus collection/Inbox, favorite, and tag filters.
- Stable, paginated bookmark results; filters can be combined.
- Responsive dashboard with bookmark cards, metadata previews, search, filters, and favorite toggles.
- Flyway-managed PostgreSQL schema and migrations.

Important current limitations:

- There is no authentication or multi-user isolation. Treat this as a local, single-user application; do not expose it publicly as-is.
- Tag listing is read-only (`GET /api/tags`). There is no tag create, update, or delete API or tag-management UI, so tags must already exist to be assigned or filtered.
- Collection CRUD is available from the backend API but is not yet available in the frontend.
- Duplicate URLs are allowed; there is no URL uniqueness constraint.
- Metadata extraction is synchronous and best-effort. It is not a background job, and failures leave extracted metadata unavailable.
- There is no production deployment configuration, container setup, or CI workflow in this workspace.
- PostgreSQL integration tests are opt-in. They were skipped in the latest local test run; a live PostgreSQL migration/runtime check remains necessary.
- The latest full backend test run has four Mockito matcher errors in `BookmarkMetadataExtractorTest` and one `SocketException` in `SafeMetadataHttpTransportTest`. The M7-focused backend tests pass; see [Validation](#validation) before treating the full backend suite as green.

AI suggestions, browser extensions, messaging integrations, and public multi-user features are not implemented.

## Technology stack

- Java 21
- Spring Boot 4.2.0, Spring MVC, Bean Validation, Spring Data JPA, and Hibernate
- PostgreSQL and Flyway
- Jsoup for HTML metadata parsing
- Apache HttpClient 5 for guarded outbound metadata requests
- React 18, Vite 6, and Tailwind CSS 3
- Vitest and React Testing Library for frontend tests

## Architecture

The frontend is a separate React application. It calls the Spring Boot REST API through the Vite `/api` development proxy. The backend uses thin controllers, request/response DTOs, transactional services, repositories, and JPA entities. Flyway owns the database schema; Hibernate runs with `ddl-auto=validate`.

Metadata fetching is performed outside bookmark write transactions. The fetcher validates HTTP/HTTPS URLs, checks and pins DNS destinations, validates redirects, and applies time, redirect-count, and response-size limits. Metadata is optional: extraction failure must not prevent saving a bookmark.

```text
React dashboard (frontend/)
       │ REST /api
       ▼
Spring MVC controllers → DTOs → services → Spring Data JPA
                                               │
                                               ▼
                                         PostgreSQL
                                      Flyway migrations
```

## Project structure

```text
LinkVault/
├── .gitignore
├── PROJECT_CONTEXT.md
├── README.md
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/linkvault/
│       │   ├── controller/   # Bookmark, collection, and tag endpoints
│       │   ├── dto/          # API request/response models
│       │   ├── entity/       # Bookmark, collection, and tag entities
│       │   ├── exception/    # Problem Details error handling
│       │   ├── repository/   # Spring Data repositories
│       │   └── service/      # CRUD, search, and metadata extraction
│       ├── main/resources/
│       │   ├── application.properties
│       │   └── db/migration/ # Flyway V1–V4 migrations
│       └── test/java/com/linkvault/
│           ├── controller/
│           ├── exception/
│           ├── integration/
│           └── service/
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    ├── vitest.config.js
    └── src/
        ├── api/              # HTTP client and API modules
        ├── components/       # Dashboard UI components
        ├── hooks/            # Dashboard state and data loading
        └── App.jsx
```

Generated directories such as `backend/target`, `frontend/node_modules`, and `frontend/dist` are not source files and are ignored by Git.

## Prerequisites

- JDK 21
- Maven (Maven 3.9 or newer recommended)
- PostgreSQL with permission to install the `pg_trgm` extension, or an administrator who can install it
- Node.js 22 or newer and npm

## PostgreSQL setup

Create a local database and user. Replace the example password locally; never commit a real password.

```sql
CREATE USER linkvault WITH PASSWORD 'replace-this-local-password';
CREATE DATABASE linkvault OWNER linkvault;
```

Flyway applies migrations on backend startup. Migration V4 enables `pg_trgm` and creates trigram indexes; if the application database user cannot install extensions, have a PostgreSQL administrator enable it first:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

The schema has `bookmarks`, `collections`, `tags`, and `bookmark_tags`. A `NULL collection_id` means Inbox. Deleting a collection preserves its bookmarks by setting their `collection_id` to `NULL`. UUIDs are used for primary keys, and bookmark/tag relationships use a composite join-table key. Bookmark URLs are not unique.

## Environment configuration

The backend reads database configuration from environment variables. The password has no source-controlled default.

| Variable | Used by | Default / requirement |
|---|---|---|
| `SPRING_DATASOURCE_URL` | Backend | `jdbc:postgresql://localhost:5432/linkvault` |
| `SPRING_DATASOURCE_USERNAME` | Backend | `linkvault` |
| `SPRING_DATASOURCE_PASSWORD` | Backend | Required; provide locally through the environment |
| `VITE_API_PROXY_TARGET` | Frontend dev server | `http://localhost:8080` |
| `VITE_API_BASE_URL` | Frontend API client | Optional; empty uses same-origin `/api` |

The existing `frontend/.env.example` is intended to document frontend placeholders. Review its values before publishing; local `.env` files are ignored.

### Start the backend

From PowerShell at the project root, set the local database values and start Spring Boot:

```powershell
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://localhost:5432/linkvault"
$env:SPRING_DATASOURCE_USERNAME = "linkvault"
$env:SPRING_DATASOURCE_PASSWORD = "replace-this-local-password"
cd backend
mvn spring-boot:run
```

The backend listens on `http://localhost:8080` by default. Flyway applies pending migrations; Hibernate validates the schema and does not create or update tables.

### Start the frontend

In a second terminal, from the project root:

```powershell
cd frontend
npm ci
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The development proxy forwards `/api` requests to `http://localhost:8080`. Set `VITE_API_PROXY_TARGET` when the backend uses another address. `VITE_API_BASE_URL` is for a separately hosted API; configure appropriate backend CORS policy before using a cross-origin deployment.

## API overview

All endpoints are unauthenticated in this milestone and are intended for local use.

### Bookmarks

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/bookmarks?page=0&size=20` | Paged bookmarks; accepts search and filter parameters |
| `GET` | `/api/bookmarks/{id}` | Get one bookmark |
| `POST` | `/api/bookmarks` | Create a bookmark (`201 Created`) |
| `PUT` | `/api/bookmarks/{id}` | Replace editable bookmark data |
| `DELETE` | `/api/bookmarks/{id}` | Delete a bookmark (`204 No Content`) |

Pagination is zero-based, defaults to 20 results, and allows sizes from 1 to 100. Bookmark results sort by `createdAt DESC, id DESC`.

Optional `GET /api/bookmarks` parameters:

- `q`: case-insensitive substring search across title, URL, and description (maximum 200 characters; `%` and `_` are treated literally).
- `collectionId`: a collection UUID or `inbox` for uncategorized bookmarks.
- `favorite`: `true` or `false`.
- `tagIds`: repeat to select up to 20 tags; bookmarks matching any selected tag qualify.

Filter groups combine with AND. Example:

```http
GET /api/bookmarks?q=spring%20boot&collectionId=inbox&favorite=false&tagIds=<tag-uuid-1>&tagIds=<tag-uuid-2>&page=0&size=20
```

When no filters are supplied, the endpoint returns all bookmarks as before. Invalid pagination or malformed filters return `400 Bad Request`.

`PUT` replaces editable bookmark data. It requires `isFavorite`; omitted optional metadata becomes `null`; a missing or null collection means Inbox; missing or empty `tagIds` removes all tags. Collection and tag IDs must already exist. Favorite toggles use this same PUT endpoint and preserve the current URL, metadata, collection, and tags. A `409 Conflict` indicates a concurrent update.

### Collections and tags

Collections have CRUD endpoints at `/api/collections` (list, get by ID, create, replace, and delete). Names are trimmed, non-blank, and limited to 120 characters; duplicates are allowed. Deleting a collection moves its bookmarks to Inbox rather than deleting them.

`GET /api/tags` returns the read-only tag catalogue as an array of `{ "id", "name" }` objects. There are no tag mutation endpoints.

Errors use Spring Problem Details responses. Bookmark and collection list responses contain `items`, `page`, `size`, `totalElements`, and `totalPages`.

### Metadata extraction and URL safety

On bookmark creation and when a PUT changes the URL, the backend makes a best-effort request for HTML metadata. It does not refetch metadata on an unchanged URL and preserves supplied title and description values. Image URLs are validated as HTTP/HTTPS and are not fetched. The configured limits are a 3-second connect timeout, 5-second read timeout, 5 redirects, and a 2 MiB response body. Unsafe/private destinations and unsafe redirect destinations are rejected. These protections still need deployment-specific security review before exposing the service to untrusted public traffic.

## Tests and builds

Frontend, from `frontend/`:

```powershell
npm test
npm run build
```

Backend, from `backend/`:

```powershell
mvn test
```

The PostgreSQL integration suite is opt-in and requires the database variables above plus a working PostgreSQL server:

```powershell
$env:RUN_POSTGRES_INTEGRATION = "true"
mvn test
```

### Latest workspace validation

- Frontend: `npm test` passed (7 tests); `npm run build` passed; `npm audit` reported 0 vulnerabilities.
- Backend M7-focused tests passed: Bookmark controller (17), search criteria (3), tag controller (1), and bookmark service (6).
- Full backend `mvn -o test` compiled the project but exited with errors in existing M5 tests: four `InvalidUseOfMatchersException` errors in `BookmarkMetadataExtractorTest` and one `SocketException` in `SafeMetadataHttpTransportTest.unusedRedirectBodyIsAbandonedInsteadOfDrained`.
- All 7 PostgreSQL integration tests were skipped because `RUN_POSTGRES_INTEGRATION=true` and a configured PostgreSQL environment were not provided. Flyway V4 and Hibernate schema validation have not been verified against a live database in this workspace.
