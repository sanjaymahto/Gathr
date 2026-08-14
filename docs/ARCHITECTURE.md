# Gathr — Architecture & System Design

> **Prefer [HOW_GATHR_WORKS.md](./HOW_GATHR_WORKS.md) for the current end-to-end story** (auth, social, My Space, digests, behavior ranking, workers). This file still has useful structure notes but some sections reflect an earlier MVP (e.g. demo-user auth).

Gathr is an AI-powered knowledge dashboard that aggregates tech articles from multiple sources, summarizes them, ranks them by relevance, and presents them in a single unified feed. Users can also bookmark arbitrary URLs (Pocket-style) and filter by category, saved state, and read status.

This document describes how the system is structured, how data flows through it, and the design decisions behind each layer.

---

## Table of Contents

1. [High-Level Overview](#high-level-overview)
2. [Monorepo Structure](#monorepo-structure)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Data Flow: Article Ingestion Pipeline](#data-flow-article-ingestion-pipeline)
6. [Database Design](#database-design)
7. [Backend Architecture](#backend-architecture)
8. [Frontend Architecture](#frontend-architecture)
9. [AI Summarization Layer](#ai-summarization-layer)
10. [Ranking System](#ranking-system)
11. [Background Jobs](#background-jobs)
12. [API Design](#api-design)
13. [Configuration & Environment](#configuration--environment)
14. [MVP Constraints & Future Direction](#mvp-constraints--future-direction)

---

## High-Level Overview

Gathr follows a **classic three-tier architecture**:

| Layer | Role |
|-------|------|
| **Presentation** | React SPA (Vite) — dashboard, filters, bookmarks |
| **Application** | Fastify REST API — business logic, validation, orchestration |
| **Data** | PostgreSQL (persistent state) + Redis (job queue, optional) |

External integrations include RSS feeds, Hacker News API, arXiv RSS, and an OpenAI-compatible LLM for summarization.

```
┌─────────────────────────────────────────────────────────────────┐
│                        User Browser                             │
│                   React Dashboard (5173)                        │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP / JSON
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Fastify API Server (3001)                   │
│  Routes → Services → Prisma → PostgreSQL                      │
│  Routes → Services → AI Provider                                │
└────────────┬───────────────────────────────┬────────────────────┘
             │                               │
             ▼                               ▼
┌────────────────────────┐     ┌────────────────────────────────┐
│      PostgreSQL        │     │   Redis + BullMQ Worker        │
│  Users, Sources,       │     │   Periodic & on-demand source  │
│  Articles, Summaries,  │     │   fetch jobs (optional)        │
│  Bookmarks             │     └────────────────────────────────┘
└────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────────┐
│              External Sources & Services                        │
│  RSS feeds · Hacker News API · arXiv · OpenAI API              │
└─────────────────────────────────────────────────────────────────┘
```

---

## Monorepo Structure

The project is a **pnpm workspace** with three packages:

```
Gathr/
├── apps/
│   ├── web/          # React frontend (Vite + TailwindCSS)
│   └── api/          # Fastify backend + BullMQ worker + Prisma
├── packages/
│   └── shared/       # Shared TypeScript types, enums, constants
├── docs/             # Documentation
├── package.json      # Root scripts (dev, build, db:*)
└── pnpm-workspace.yaml
```

### Package responsibilities

| Package | Name | Purpose |
|---------|------|---------|
| `apps/web` | `@gathr/web` | User-facing dashboard |
| `apps/api` | `@gathr/api` | REST API, ingestion pipeline, background worker |
| `packages/shared` | `@gathr/shared` | Contract types shared between web and API |

The shared package ensures the frontend and backend agree on request/response shapes, enums (`ArticleCategory`, `SourceType`, `ArticleSort`), and API types — reducing drift and enabling type-safe client code.

---

## Technology Stack

### Frontend (`apps/web`)

| Concern | Choice |
|---------|--------|
| Framework | React 18 + TypeScript |
| Build tool | Vite |
| Styling | TailwindCSS (CSS variables for theming) |
| Server state | TanStack Query (infinite scroll, cache invalidation) |
| Client state | Zustand (UI filters, modals, theme) |
| HTTP | Native `fetch` via a thin `apiClient` wrapper |

### Backend (`apps/api`)

| Concern | Choice |
|---------|--------|
| HTTP server | Fastify 5 |
| ORM | Prisma 6 |
| Database | PostgreSQL 16+ |
| Job queue | BullMQ + Redis 7+ (optional) |
| Validation | Zod (request schemas in routes) |
| RSS parsing | `rss-parser` |
| HTML extraction | Cheerio |
| AI | OpenAI SDK (OpenAI-compatible endpoints supported) |

### Infrastructure (local dev)

- PostgreSQL for all persistent data
- Redis for background job scheduling (API works without it)
- No container orchestration in MVP — local `brew services` setup

---

## System Architecture

### Layered backend design

The API follows a **Route → Service → Data** pattern:

```
HTTP Request
    │
    ▼
┌──────────────┐
│   Routes     │  Zod validation, demo user resolution, HTTP mapping
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  Services    │  Business logic, orchestration, external calls
└──────┬───────┘
       │
       ├──────────────────┬─────────────────┐
       ▼                  ▼                 ▼
┌─────────────┐   ┌──────────────┐   ┌─────────────┐
│   Prisma    │   │ FeedFetcher  │   │ AI Provider │
│  (Postgres) │   │ SourceDetect │   │  (OpenAI)   │
└─────────────┘   └──────────────┘   └─────────────┘
```

### Core services

| Service | Responsibility |
|---------|----------------|
| `SourceService` | CRUD for sources, preview, orchestrates ingestion |
| `FeedFetcherService` | Fetches articles by source type (RSS, HN, arXiv, mocks) |
| `SourceDetectorService` | Detects source type from URL, discovers RSS feeds |
| `ArticleExtractorService` | Normalizes RSS items, extracts metadata from HTML |
| `RankingService` | Computes `importanceScore` per article |
| `SummarizerService` | Calls AI provider, persists `ArticleSummary` |
| `ArticleService` | Query/filter/paginate articles, save/unsave |
| `BookmarkService` | Save arbitrary URLs, mark read/unread |

---

## Data Flow: Article Ingestion Pipeline

When a source is created or a background job runs, articles move through this pipeline:

```mermaid
sequenceDiagram
    participant Job as BullMQ Worker / createSource
    participant SS as SourceService
    participant FF as FeedFetcherService
    participant Dedupe as dedupe util
    participant Rank as RankingService
    participant Sum as SummarizerService
    participant DB as PostgreSQL

    Job->>SS: ingestSource(sourceId)
    SS->>FF: fetchArticles(type, url, rssUrl)
    FF-->>SS: NormalizedArticle[]

    loop For each article
        SS->>Dedupe: isDuplicateArticle(article)
        alt Duplicate
            Dedupe-->>SS: skip
        else New article
            SS->>Rank: rankArticle(article, sourceType, userId)
            Rank-->>SS: importanceScore
            SS->>DB: create Article
            SS->>Sum: summarizeAndSave(articleId, title, excerpt)
            Sum->>DB: upsert ArticleSummary
        end
    end

    SS->>DB: update source.lastFetchedAt
```

### Source preview flow (before adding a source)

1. User submits a URL in `AddSourceModal`.
2. API `POST /sources/preview` runs `SourceService.previewSource`.
3. `SourceDetectorService` infers type (Reddit, HN, arXiv, GitHub, website).
4. For websites, `discoverRss()` scans HTML for `<link rel="alternate" type="application/rss+xml">`.
5. `FeedFetcherService` fetches up to 5 preview articles.
6. UI shows validation result and sample headlines before the user confirms.

### Bookmark flow (manual URL save)

1. User pastes a URL in `SaveBookmarkModal`.
2. API `POST /bookmarks` runs `BookmarkService.bookmarkUrl`.
3. If the canonical URL already exists, it is linked to the user's saved list.
4. Otherwise, `ArticleExtractorService` scrapes Open Graph / meta tags from the page.
5. A synthetic `MANUAL` source named "Bookmarks" is created per user if needed.
6. Article is created, summarized, and immediately saved for the user.

### Deduplication strategy

Before inserting an article, `isDuplicateArticle` checks:

1. **Canonical URL match** — normalized URL uniqueness across all articles.
2. **Fuzzy title match** — Levenshtein similarity > 0.85 against articles from the last 7 days (catches syndicated/reposted content).

---

## Database Design

PostgreSQL schema (via Prisma):

```mermaid
erDiagram
    User ||--o{ Source : owns
    User ||--o| UserPreference : has
    User ||--o{ SavedArticle : saves
    Source ||--o{ Article : publishes
    Article ||--o| ArticleSummary : has
    Article ||--o{ SavedArticle : saved_by

    User {
        string id PK
        string email UK
        string name
    }

    UserPreference {
        string id PK
        string userId FK
        string[] interestedCategories
    }

    Source {
        string id PK
        string userId FK
        string name
        enum type
        string url
        string rssUrl
        enum category
        int fetchFrequency
        enum status
        datetime lastFetchedAt
    }

    Article {
        string id PK
        string sourceId FK
        string title
        string url
        string canonicalUrl UK
        text content
        text excerpt
        datetime publishedAt
        enum category
        string[] tags
        float importanceScore
    }

    ArticleSummary {
        string id PK
        string articleId FK UK
        text summary
        text whyItMatters
        string model
    }

    SavedArticle {
        string id PK
        string userId FK
        string articleId FK
        datetime readAt
        datetime createdAt
    }
```

### Key indexes and constraints

| Constraint | Purpose |
|------------|---------|
| `Article.canonicalUrl` unique | Global deduplication by URL |
| `Article (sourceId, url)` unique | No duplicate URLs per source |
| `SavedArticle (userId, articleId)` unique | One save record per user per article |
| Index on `publishedAt DESC` | Date-sorted feeds |
| Index on `importanceScore DESC` | Ranked feeds |
| Index on `category` | Category filtering |

### Enums

- **SourceType**: `RSS`, `WEBSITE`, `GITHUB`, `REDDIT`, `HACKER_NEWS`, `ARXIV`, `YOUTUBE`, `NEWSLETTER`, `MANUAL`
- **SourceStatus**: `ACTIVE`, `PAUSED`, `ERROR`
- **ArticleCategory**: `AI`, `FRONTEND`, `BACKEND`, `ARCHITECTURE`, `SYSTEM_DESIGN`, `STARTUPS`, `PAPERS`, `GENERAL`

---

## Backend Architecture

### Route modules

All routes are prefixed with `/api/v1`:

| Module | Endpoints |
|--------|-----------|
| `healthRoutes` | `GET /health` — DB and Redis connectivity |
| `articleRoutes` | List, get, save, unsave, mark read |
| `sourceRoutes` | List, preview, create, update, delete |
| `bookmarkRoutes` | `POST /bookmarks` — save URL |

### Error handling

A centralized Fastify error handler maps:

- `AppError` → structured JSON with `code`, `message`, `details`, and HTTP status
- Zod validation errors → `400 VALIDATION_ERROR`
- Unknown errors → `500 INTERNAL_ERROR` (logged server-side)

### Demo user model (MVP)

There is no authentication UI. Every request resolves a user via `getDemoUserId()`:

1. Use `DEMO_USER_ID` env var if set.
2. Otherwise look up `demo@aitechradar.local` (created by `pnpm db:seed`).

This keeps the API **extension-ready** for a future auth layer without changing route signatures.

### Feed fetching by source type

| SourceType | Fetch strategy |
|------------|----------------|
| `RSS`, `NEWSLETTER` | `rss-parser` on `rssUrl` or `url` |
| `HACKER_NEWS` | Firebase API (`topstories` + item details) |
| `ARXIV` | RSS feed (default: `cs.AI`) |
| `WEBSITE` | RSS if discovered; otherwise mock placeholders |
| `GITHUB`, `REDDIT` | Mock data (full parsers planned) |
| `MANUAL` | Used for user bookmarks (no periodic fetch) |

---

## Frontend Architecture

### Component hierarchy

```
App
└── QueryClientProvider
    └── AppShell
        ├── Sidebar              (navigation, categories, bookmarks toggle)
        ├── DashboardPage
        │   ├── FeedToolbar      (search, sort)
        │   └── ArticleFeed      (infinite scroll list)
        │       └── ArticleCard  (summary, save, read actions)
        ├── AddSourceModal
        └── SaveBookmarkModal
```

### State management split

| State type | Tool | Examples |
|------------|------|----------|
| Server/async data | TanStack Query | Articles, sources, mutations |
| UI/client preferences | Zustand (`uiStore`) | Category filter, saved-only mode, search, sort, theme, modal open state |

This separation keeps API cache logic in React Query while UI toggles remain lightweight and synchronous.

### Data fetching pattern

`useArticles` builds query params from the Zustand store and uses **`useInfiniteQuery`** with:

- Page size: 20
- Intersection Observer sentinel for infinite scroll
- Query key derived from all active filters (category, saved, unread, search, sort)
- Cache invalidation on save/bookmark/read mutations

### Theming

Theme (`light` / `dark`) is stored in `localStorage` and applied via a `dark` class on `<html>`. Tailwind CSS variables (`bg-surface`, `text-accent`, etc.) drive consistent light/dark styling.

---

## AI Summarization Layer

The AI layer uses a **provider abstraction** (`AiProvider` interface):

```typescript
interface AiProvider {
  summarize(input: SummarizeInput): Promise<SummarizeOutput>
}
```

### Provider selection

`createAiProvider()` in `openaiProvider.ts`:

- If `OPENAI_API_KEY` is set → `OpenAiProvider` (real LLM calls)
- Otherwise → `MockAiProvider` (deterministic placeholder summaries)

### Summarization prompt

The OpenAI provider sends a structured prompt requesting JSON with:

- `summary` — 2–3 sentence overview
- `whyItMatters` — 1–2 sentences on relevance to software engineers

Results are stored in `ArticleSummary` with the model name for traceability.

Summarization runs:

- During source ingestion (every new article)
- When bookmarking a new URL (errors are swallowed for bookmarks to avoid blocking saves)

---

## Ranking System

Each article receives an **`importanceScore`** (0–1) computed by `RankingService`:

```
importanceScore =
  freshnessScore    × 0.30
+ sourceQualityScore × 0.25
+ popularityScore    × 0.20
+ userInterestScore  × 0.25
```

| Factor | Calculation |
|--------|-------------|
| **Freshness** | Exponential decay: `exp(-hoursAgo / 48)` — newer articles score higher |
| **Source quality** | Fixed map per `SourceType` (e.g. HN: 0.9, RSS: 0.75, MANUAL: 0.5) |
| **Popularity** | From fetcher (e.g. HN upvote score normalized); default 0.5 |
| **User interest** | 1.0 if article category is in user's `interestedCategories`; else 0.5 |

User preferences come from `UserPreference.interestedCategories`, seeded with tech categories for the demo user.

Articles can be sorted by **importance** (default) or **date** (`publishedAt`).

---

## Background Jobs

### Queue: `fetch-sources` (BullMQ + Redis)

| Job name | Trigger | Action |
|----------|---------|--------|
| `fetch-source` | Enqueued per source (future/on-demand) | Ingest one source |
| `fetch-all-sources` | Worker interval (every 15 min) | Ingest all `ACTIVE` sources |

The worker process runs separately:

```bash
pnpm dev:worker
```

### Graceful degradation

- If Redis is unavailable, enqueue calls log a warning and return — the API and dashboard still work.
- Ingestion also runs **synchronously** when a source is created via `POST /sources`.
- Seed script (`pnpm db:seed`) ingests default RSS sources on setup.

---

## API Design

### Conventions

- Base path: `/api/v1`
- Response envelope: `{ data: T, meta?: { total, page, limit } }`
- Errors: `{ error: { code, message, details? } }`
- Validation: Zod schemas co-located with route handlers

### Endpoint reference

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Service health (DB, Redis) |
| `GET` | `/articles` | Paginated article feed (filters: category, saved, unread, q, sort) |
| `GET` | `/articles/:id` | Single article with summary and save state |
| `POST` | `/articles/:id/save` | Bookmark an article |
| `DELETE` | `/articles/:id/save` | Remove bookmark |
| `PATCH` | `/articles/:id/read` | Mark bookmark read/unread |
| `GET` | `/sources` | List user's sources |
| `POST` | `/sources/preview` | Preview URL before adding |
| `POST` | `/sources` | Create source + immediate ingest |
| `PATCH` | `/sources/:id` | Update source metadata/status |
| `DELETE` | `/sources/:id` | Delete source and cascade articles |
| `POST` | `/bookmarks` | Save arbitrary URL |

### Article query parameters

| Param | Type | Description |
|-------|------|-------------|
| `category` | enum | Filter by `ArticleCategory` |
| `saved` | boolean | Show only saved articles |
| `unread` | boolean | Saved articles without `readAt` |
| `sourceId` | string | Filter by source |
| `sort` | `IMPORTANCE` \| `DATE` | Sort order |
| `q` | string | Full-text search (title, excerpt, author, source name, summary) |
| `page`, `limit` | number | Pagination (max limit: 50) |

---

## Configuration & Environment

Key environment variables (see `.env.example`):

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `REDIS_URL` | No | Redis for BullMQ (default: `redis://localhost:6379`) |
| `DEMO_USER_ID` | No | Override demo user lookup |
| `OPENAI_API_KEY` | No | Enables real AI summaries |
| `OPENAI_BASE_URL` | No | OpenAI-compatible API base URL |
| `OPENAI_MODEL` | No | Model name (default: `gpt-4o-mini`) |
| `API_PORT` | No | API port (default: 3001) |
| `CORS_ORIGIN` | No | Allowed frontend origin (default: `http://localhost:5173`) |

Frontend:

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | API base URL (default: `http://localhost:3001/api/v1`) |

---

## MVP Constraints & Future Direction

### Current MVP limitations

| Area | Current behavior |
|------|------------------|
| **Authentication** | Single demo user; no login UI |
| **AI** | Mock provider when no API key |
| **GitHub / Reddit** | Mock fetchers; real parsers not yet implemented |
| **Chrome extension** | Planned; APIs designed to support it |
| **Multi-user** | Schema supports users; routing uses demo user only |

### Planned extension points

1. **Auth middleware** — Replace `getDemoUserId()` with session/JWT resolution; routes already scoped by `userId`.
2. **Real GitHub/Reddit parsers** — Swap mock methods in `FeedFetcherService`.
3. **Chrome extension** — Consume existing REST API for bookmarking and feed access.
4. **Per-source fetch scheduling** — `fetchFrequency` field exists; worker currently uses a global 15-minute interval.
5. **WebSocket / SSE** — Push new articles to dashboard in real time.
6. **Source error handling** — `SourceStatus.ERROR` enum exists; error recovery logic can be expanded.

### Design principles embodied in the codebase

- **Shared types** prevent API contract drift between frontend and backend.
- **Service layer** keeps routes thin and logic testable.
- **Provider pattern** for AI allows swapping models/vendors without touching ingestion code.
- **Optional Redis** keeps local development simple while supporting production-grade background fetching.
- **Normalized articles** (`NormalizedArticle`) decouple fetchers from persistence, making new source types easy to add.

---

## Running the System

```bash
# Install and setup
pnpm install
cp .env.example .env
cp .env.example apps/api/.env
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# Development (API + Web in parallel)
pnpm dev

# Background worker (optional, requires Redis)
pnpm dev:worker
```

| Service | URL |
|---------|-----|
| Web dashboard | http://localhost:5173 |
| API | http://localhost:3001/api/v1 |
| Health check | http://localhost:3001/api/v1/health |

---

*Last updated: June 2026*
