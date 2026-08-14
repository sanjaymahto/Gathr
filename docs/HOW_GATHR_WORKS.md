# How Gathr Works — End to End

A plain-language tour of the whole product: what you see in the browser, what the API does, how articles get into the database, what the background worker is for, and how the pieces talk to each other — plus **why we picked each major tool** and what we give up.

If you want feature lists, see [FEATURES.md](./FEATURES.md). For extraction or ranking deep-dives, see [EXTRACTION_ENGINE.md](./EXTRACTION_ENGINE.md) and [RANKING_SYSTEM.md](./RANKING_SYSTEM.md).

---

## Table of contents

1. [What Gathr is (in one minute)](#1-what-gathr-is-in-one-minute)
2. [The big picture](#2-the-big-picture)
3. [How the repo is organized](#3-how-the-repo-is-organized)
4. [What runs when you develop](#4-what-runs-when-you-develop)
5. [Frontend: what the browser does](#5-frontend-what-the-browser-does)
6. [Backend: what the API does](#6-backend-what-the-api-does)
7. [Authentication](#7-authentication)
8. [Database: what we store](#8-database-what-we-store)
9. [How articles get into Gathr](#9-how-articles-get-into-gathr)
10. [How your feed is built](#10-how-your-feed-is-built)
11. [Ranking & personalization](#11-ranking--personalization)
12. [AI summaries](#12-ai-summaries)
13. [Bookmarks, favourites & reading](#13-bookmarks-favourites--reading)
14. [My Space (your writing)](#14-my-space-your-writing)
15. [People, follows & engagement](#15-people-follows--engagement)
16. [Notifications](#16-notifications)
17. [Background worker & Redis](#17-background-worker--redis)
18. [External services](#18-external-services)
19. [A day in the life of one article](#19-a-day-in-the-life-of-one-article)
20. [Where to look in the code](#20-where-to-look-in-the-code)
21. [Why we chose these tools (and the trade-offs)](#21-why-we-chose-these-tools-and-the-trade-offs)

---

## 1. What Gathr is (in one minute)

Gathr is a personal reading hub for tech.

You:

1. Sign up and pick topics you care about.
2. Add blogs, newsletters, Hacker News, arXiv, etc. as **sources**.
3. Gathr periodically **fetches** new articles from those sources.
4. It **dedupes**, **ranks**, and **summarizes** them.
5. You browse one feed (Following / For You / Unread), save links, write your own pieces, follow other writers, and get in-app notifications.

Nothing magical: browser UI → REST API → PostgreSQL, with a separate worker that keeps feeds fresh.

---

## 2. The big picture

```
┌─────────────────────────────────────────────────────────────┐
│  Browser (React app on port 5173)                           │
│  Login, feed, sources, reader, My Space, notifications      │
└────────────────────────────┬────────────────────────────────┘
                             │ HTTPS / JSON
                             │ Cookie: gathr_session (JWT)
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  Fastify API (port 3001)  —  /api/v1/...                    │
│  Auth, articles, sources, social, digests, Unsplash         │
│  Routes → Services → Prisma                                 │
└───────┬───────────────────────────────┬─────────────────────┘
        │                               │
        ▼                               ▼
┌───────────────────┐         ┌───────────────────────────────┐
│  PostgreSQL       │         │  Redis + BullMQ worker         │
│  Users, sources,  │         │  (optional but recommended)   │
│  articles, saves, │         │  Every 15 min: fetch sources  │
│  follows, notifs, │         │  Every 24h: digests + rerank  │
│  behavior, etc.   │         └───────────────────────────────┘
└─────────┬─────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────┐
│  Outside world                                              │
│  RSS/Atom · Hacker News API · arXiv · HTML pages · OpenAI · │
│  Unsplash                                                   │
└─────────────────────────────────────────────────────────────┘
```

**Three processes you’ll care about locally:**

| Process | Command | Role |
|---------|---------|------|
| Web | `pnpm dev` (starts with API) | UI |
| API | same `pnpm dev` | HTTP server |
| Worker | `pnpm dev:worker` | Background fetch / digest / rerank |

The API still works without Redis/worker — you can add sources and they ingest **immediately** on create/refresh. The worker is what keeps feeds updating while you sleep.

---

## 3. How the repo is organized

Gathr is a **pnpm monorepo**:

```
Gathr/
├── apps/
│   ├── web/          # React + Vite frontend (@gathr/web)
│   └── api/          # Fastify API + Prisma + BullMQ worker (@gathr/api)
├── packages/
│   └── shared/       # Shared TypeScript types & constants (@gathr/shared)
├── docs/             # Documentation (this file lives here)
└── package.json      # Root scripts: dev, build, db:migrate, db:seed
```

**Why `shared`?** Frontend and backend share the same enums and request/response shapes (feed modes, auth cookie name, categories, etc.) so they don’t drift apart.

---

## 4. What runs when you develop

```bash
pnpm install
cp .env.example .env          # and usually apps/api/.env too
pnpm db:generate
pnpm db:migrate
pnpm db:seed                  # demo user + default sources

pnpm dev                      # web :5173 + api :3001
pnpm dev:worker               # needs Redis running
```

| Service | URL |
|---------|-----|
| Dashboard | http://localhost:5173 |
| API | http://localhost:3001/api/v1 |
| Health | http://localhost:3001/api/v1/health |

In development, Vite **proxies** `/api` to the API, so the browser can call `/api/v1/...` on the same origin and cookies work cleanly.

---

## 5. Frontend: what the browser does

### Stack

- React 18 + TypeScript + Vite
- React Router for pages
- TanStack Query for server data (feed, sources, notifications…)
- Zustand for UI/auth state (filters, theme, logged-in user)
- Tailwind for styling
- Native `fetch` with cookies (`credentials: 'include'`)

### Pages you’ll hit

| Route | What it is |
|-------|------------|
| `/login`, `/signup`, `/forgot-password`, `/reset-password` | Auth |
| `/onboarding/interests` | Pick topics after signup |
| `/` | Main feed (also bookmarks/favourites via sidebar toggles) |
| `/articles/:id` | In-app article reader |
| `/sources` | Manage what you follow |
| `/my-space`, `/my-space/new`, `/my-space/:id/edit` | Your writing |
| `/u/:username` | Public profile |
| `/profile` | Settings (name, bio, interests, password, theme) |

Layout: **sidebar + main content** (`AppShell`). On mobile, a hamburger header + notification bell.

### How the UI talks to the API

1. Almost every screen uses a hook (`useArticles`, `useSources`, …).
2. The hook calls `apiClient` → `GET/POST /api/v1/...` with the session cookie.
3. TanStack Query caches the response and refreshes when filters change or after mutations (save, follow, etc.).
4. Zustand `uiStore` holds things like: category filter, Following vs For You, search text, dark mode.

The frontend **never stores the JWT**. The cookie is `httpOnly` — JavaScript can’t read it; the browser just sends it.

### Feed modes (UI → API)

| Tab | API `feed=` | Rough idea |
|-----|-------------|------------|
| Following | `following` | Newest from your sources (+ followed writers) |
| For You | `foryou` | Ordered by `importanceScore` / interests |
| Unread | `unread` | Things you haven’t finished |

Bookmarks and favourites are **not separate routes** — the sidebar flips flags and the same dashboard reloads with `saved=true` or `favorite=true`.

---

## 6. Backend: what the API does

### Stack

- **Fastify 5** HTTP server
- **Prisma** ORM → **PostgreSQL**
- **Zod** validation on routes
- **BullMQ** + Redis for background jobs
- Service layer: routes stay thin; business logic lives in `services/`

### Request path

```
HTTP request
    → Route (auth check + Zod parse)
        → Service (business rules)
            → Prisma / external fetch / AI
        ← JSON { data, meta? } or { error }
```

Base path: **`/api/v1`**.

### Main API areas

| Area | Examples |
|------|----------|
| Auth | register, login, logout, me, password reset |
| Users / prefs | profile, interests, muted keywords/sources |
| Categories | built-in + custom topic buckets |
| Sources | preview, create, refresh, mute/boost via prefs & boost field |
| Articles | list/filter, save, favourite, progress, notes |
| Bookmarks | paste any URL |
| Digests | today’s shortlist |
| Behavior | reading events for personalization |
| My Space | drafts / publish |
| Profiles / people | public pages, search, suggestions, follow |
| Engagement | claps, comments, comment likes (on published writing) |
| Notifications | list, unread count, mark read |
| Unsplash | cover image search for My Space |
| Health | DB (+ Redis) check |

---

## 7. Authentication

1. You register with email + password (bcrypt hash stored).
2. API creates a **JWT** and sets cookie **`gathr_session`** (`httpOnly`, `SameSite=Lax`).
3. Later requests: auth plugin reads the cookie, verifies JWT, attaches `userId` to the request.
4. Most routes require login (`requireAuth`). Public exceptions: register/login/forgot/reset, health, and public profile pages’ data still go through authenticated APIs when you’re logged in.

Password reset: a hashed token is stored in `PasswordResetToken`. Email sending isn’t wired yet in local/dev — the API can return a reset URL for testing.

After signup, onboarding asks for **at least three interest topics**. That seeds ranking and the For You feed.

---

## 8. Database: what we store

Everything durable lives in **PostgreSQL** (Prisma schema: `apps/api/prisma/schema.prisma`).

### Mental model

```
User
 ├── Preferences (interests, mutes)
 ├── Categories
 ├── Sources ──► Articles ──► ArticleSummary
 │                 ├── SavedArticle / FavoriteArticle
 │                 ├── UserArticleRead (progress)
 │                 └── Claps / Comments (mainly published My Space)
 ├── Follows (who you follow / who follows you)
 ├── Notifications
 ├── UserEvents + UserBehaviorProfile (personalization)
 └── DailyDigest
```

### Important tables (plain English)

| Table | Meaning |
|-------|---------|
| **User** | Account: email, username, bio, avatar, password hash |
| **UserPreference** | Topics you like; muted keywords; muted source IDs |
| **Category** | Your topic labels (defaults + custom) |
| **Source** | A feed you follow (URL, type, RSS, extraction mode, boost, health) |
| **Article** | One story: title, URL, content/excerpt, score, story group |
| **ArticleSummary** | AI `summary` + `whyItMatters` |
| **SavedArticle** | Bookmark + optional note + read-at |
| **FavoriteArticle** | Starred items |
| **UserArticleRead** | Scroll progress / opened-at (powers Unread) |
| **UserFollow** | Social graph |
| **ArticleClap / ArticleComment / ArticleCommentLike** | Engagement on published writing |
| **Notification** | In-app bell items |
| **UserEvent** | Telemetry (opened, saved, …) |
| **UserBehaviorProfile** | Learned affinities for ranking |
| **DailyDigest** | Per-user, per-day list of article IDs |
| **PasswordResetToken** | Reset flow |

### Special “fake” sources

Some `MANUAL` sources are not real websites:

- **Bookmarks** — holds URLs you pasted to save.
- **My Space** — holds your drafts and published writing (status `PAUSED` so the worker never “fetches” it).

### Enums you’ll see often

- **SourceType**: RSS, WEBSITE, GITHUB, REDDIT, HACKER_NEWS, ARXIV, YOUTUBE, NEWSLETTER, MANUAL  
- **SourceStatus**: ACTIVE, PAUSED, ERROR  
- **ExtractionMode**: DIRECT, DIGEST, LISTING (see extraction docs)  
- **NotificationType**: clap, comment, reply, new follower, followed user published, new feed articles  

---

## 9. How articles get into Gathr

This is the heart of the product: **ingestion**.

### Adding a source (happy path)

```
You paste a URL in Sources
        │
        ▼
POST /sources/preview
  → Validate URL (known site? RSS? digest? listing?)
  → Fetch a few sample articles
  → UI shows preview
        │
        ▼
POST /sources
  → Save Source row
  → Immediately ingestSource() in the same request
        │
        ▼
Worker later re-ingests ACTIVE sources every ~15 minutes
```

Manual refresh: `POST /sources/:id/refresh` — same ingest, on demand.

### Inside `ingestSource` (step by step)

1. **Fetch** — `FeedFetcherService` pulls items based on type + extraction mode:
   - **DIRECT** — each RSS/API item is an article (blogs, HN, arXiv…).
   - **DIGEST** — open a newsletter issue, expand outbound links to real articles (TLDR-style).
   - **LISTING** — scrape an archive/homepage for article URLs (curated known sites).
2. **Quality filter** — drop bot-walls, sitemaps, junk titles.
3. **Dedupe** — skip if this source already has that URL (and broader story clustering can group the same story across sources).
4. **Rank** — compute `importanceScore` for you.
5. **Save** — create `Article` (+ optional content/excerpt/cover).
6. **Summarize** — AI writes summary + why-it-matters → `ArticleSummary`.
7. **Notify** — “new articles from your feeds” (not for My Space).
8. **Cleanup** — if the source has an article TTL, delete old unsaved articles past the cutoff.
9. **Health** — on failure, bump `consecutiveFailures`; after enough failures, mark source `ERROR` so the UI can ask you to fix/reactivate.

Detailed “how we find links” → [EXTRACTION_ENGINE.md](./EXTRACTION_ENGINE.md).

---

## 10. How your feed is built

When the dashboard loads, the web app calls:

```
GET /api/v1/articles?feed=foryou&page=1&limit=20&...
```

`ArticleService` assembles candidates roughly like this:

**Included**

- Articles from **your** sources (except My Space drafts plumbing).
- **Published** My Space articles from people you **follow**.
- Published writing from people you don’t follow but who overlap your **interests** (discovery).

**Excluded / softened**

- Muted sources and muted keywords.
- For You may filter toward interest-mapped categories.

**Presentation extras**

- **Story clustering** (`grouped=true` by default): same story from multiple outlets collapses into one card you can expand.
- Search `q`, category, source, saved/favourite filters.
- Sort by importance or date.
- Infinite scroll: page through results; web uses an Intersection Observer sentinel.

**Today’s digest**: separate endpoint `GET /digests/today` — a short list of top unread picks for the day (generated by the worker; shown as a collapsible section).

---

## 11. Ranking & personalization

Each article gets an **`importanceScore`** between ~0 and 1. For You (and digests) lean on this number.

### Classic recipe (no behavior history yet)

```
importanceScore ≈
    Freshness        × 30%
  + Source quality   × 25%
  + Popularity       × 20%
  + Your interests   × 25%
```

- **Freshness** — newer is hotter (exponential decay over ~48 hours).
- **Source quality** — type maps to a quality class (Research, Community, Curated, …).
- **Popularity** — e.g. HN points when available; otherwise a neutral 0.5.
- **Interests** — match your onboarding topics / tags.

If you **boost** a source, score is multiplied (capped at 1).

### When Gathr knows your habits

Reading events (`ARTICLE_OPENED`, progress, save, favourite, …) feed **`UserBehaviorProfile`**. Ranking then blends in affinity for sources/categories/hours you actually use:

```
… + behaviorScore × 20%   (and the other weights shrink a bit)
```

Profiles refresh on demand and via the **daily worker job**, which also **re-ranks** your articles after interests or behavior change.

More detail → [RANKING_SYSTEM.md](./RANKING_SYSTEM.md).

---

## 12. AI summaries

After a new article is saved (ingest or bookmark):

1. `SummarizerService` calls an **AI provider**.
2. If `OPENAI_API_KEY` is set → real OpenAI-compatible model.
3. Otherwise → **mock** summaries (so local dev still works).
4. Result stored in `ArticleSummary`: short **summary** + **why it matters**.

Summaries are for triage — ranking itself is the weighted score above, not “the LLM decided this is important.”

---

## 13. Bookmarks, favourites & reading

| Action | What happens |
|--------|----------------|
| Save from feed | `SavedArticle` row |
| Favourite / star | `FavoriteArticle` row |
| Paste any URL | `POST /bookmarks` → scrape page meta → article under MANUAL Bookmarks source → summarize → save |
| Note | Optional text on a saved item |
| Open article | `opened` + progress updates on `UserArticleRead` |
| Scroll ~90% | Treated as completed for Unread purposes |
| Mark read on bookmark | `readAt` on `SavedArticle` |

These signals also become **behavior events** that improve For You over time.

---

## 14. My Space (your writing)

My Space is your built-in writing studio, stored as articles on a private MANUAL source:

1. Create a draft (`publishedAt` empty).
2. Edit Markdown in the web editor; optional cover (upload or Unsplash).
3. **Publish** requires a **username** — sets `publishedAt`, shows on `/u/:username`, fans out notifications to followers.
4. Unpublish / delete as needed.
5. Others can clap and comment on **published** pieces only.

Your own drafts do **not** pollute the main news feed as “new feed articles.”

---

## 15. People, follows & engagement

- Search people / see suggestions in the sidebar.
- Follow → `UserFollow` + `NEW_FOLLOWER` notification.
- Followed writers’ publishes appear in your feed + `FOLLOWED_USER_PUBLISHED` notifications.
- On a public article: clap (1–10), comment, reply, like a comment.

Engagement is scoped to **published My Space** content, not every RSS article.

---

## 16. Notifications

In-app only (bell + unread badge). Types:

| Type | When |
|------|------|
| `NEW_FEED_ARTICLES` | Ingest found new items for your sources |
| `FOLLOWED_USER_PUBLISHED` | Someone you follow published |
| `NEW_FOLLOWER` | Someone followed you |
| `ARTICLE_CLAP` | First clap on your piece |
| `ARTICLE_COMMENT` / `COMMENT_REPLY` | Comments on your writing |

API: list, unread count (UI polls ~30s), mark one/all read, clear. Tapping deep-links to the article or profile.

---

## 17. Background worker & Redis

### Why a worker?

HTTP requests should stay fast. Slow “check every feed for every user” work belongs in a **separate process**.

### Queue

- Library: **BullMQ**
- Redis URL: `REDIS_URL` (default `redis://localhost:6379`)
- Queue name: **`fetch-sources`**

### Jobs

| Job name | Schedule | What it does |
|----------|----------|--------------|
| `fetch-all-sources` | Every **15 minutes** | Ingest every `ACTIVE` source |
| `fetch-source` | On demand (helper exists; create/refresh usually ingest in-process) | Ingest one source |
| `daily-digest` | Every **~24 hours** | Build top ~8 unread picks per user → `DailyDigest` |
| `refresh-behavior-profiles` | Every **~24 hours** | Rebuild affinity profiles + re-score articles |

Schedules are simple `setInterval`s inside `apps/api/src/jobs/worker.ts` (not Redis cron).

### If Redis is down

- Enqueue calls log a warning and move on.
- Dashboard and API keep working.
- New sources still ingest on create/refresh **inside the API process**.
- You just won’t get automatic periodic refresh / digests / nightly rerank until the worker + Redis are healthy.

---

## 18. External services

| Service | Used for | Required? |
|---------|----------|-----------|
| **PostgreSQL** | All persistent data | Yes |
| **Redis** | Job queue | No for basic use; yes for background refresh |
| **RSS / Atom feeds** | Most blogs & newsletters | Per source |
| **Hacker News Firebase API** | HN stories | When you add HN |
| **arXiv RSS** | Papers | When you add arXiv |
| **HTML fetch + Cheerio** | Digests, listings, bookmark meta | As needed |
| **OpenAI (or compatible)** | Summaries | No — mocks if missing |
| **Unsplash** | My Space covers | Optional (`UNSPLASH_ACCESS_KEY`) |

GitHub / Reddit fetchers are still largely **mock / limited** compared to RSS/HN/arXiv.

---

## 19. A day in the life of one article

End-to-end story:

1. **You** add `https://example.com` (or TLDR, Substack, HN…).
2. **Preview** proves Gathr can find real article links.
3. **Create source** → first ingest runs now.
4. Fetcher returns normalized items → dedupe → **rank for you** → save rows → **AI summary**.
5. Worker, every 15 minutes, finds a **new** post on that feed → same pipeline → notification.
6. **Dashboard** loads; For You puts high-score items first; clustering may merge duplicate coverage.
7. You **open** the reader → progress ticks → Unread updates → behavior event logged.
8. You **save** it with a note — or **favourite** it.
9. Overnight, worker builds **today’s digest** and refreshes **behavior profiles**, maybe re-ranking older items.
10. Separately, a writer you follow **publishes** in My Space → it shows in your feed and your bell rings.

That’s the full loop: **UI → API → DB → (worker) → external web → AI → back to UI**.

---

## 20. Where to look in the code

### Frontend (`apps/web/src/`)

| Path | Role |
|------|------|
| `App.tsx` | Routes |
| `components/layout/AppShell.tsx` | Shell / sidebar |
| `api/client.ts` | Authenticated fetch wrapper |
| `stores/authStore.ts`, `stores/uiStore.ts` | Session + UI filters |
| `hooks/useArticles.ts`, `useSources.ts`, … | Data + mutations |

### Backend (`apps/api/src/`)

| Path | Role |
|------|------|
| `index.ts` | API entry |
| `plugins/auth.ts`, `plugins/prisma.ts` | Cookie JWT, DB client |
| `routes/*` | HTTP endpoints |
| `services/SourceService.ts` | Ingest orchestration |
| `services/FeedFetcherService.ts` + `services/extraction/*` | Finding articles |
| `services/ArticleService.ts` | Feed assembly |
| `services/RankingService.ts` | Scores |
| `services/SummarizerService.ts` + `ai/*` | Summaries |
| `services/BehaviorService.ts`, `DigestService.ts` | Personalization / digest |
| `jobs/worker.ts`, `jobs/queue.ts` | Background jobs |
| `prisma/schema.prisma` | Database truth |

### Shared

| Path | Role |
|------|------|
| `packages/shared/src` | Types, enums, cookie name, feed modes, constants |

---

## 21. Why we chose these tools (and the trade-offs)

Short version: Gathr needs a **relational** model (users ↔ sources ↔ articles ↔ saves ↔ follows), a **typed** TypeScript codebase, **reliable background jobs**, and a **fast React SPA**. We picked boring, well-supported tools that fit that shape — and accepted the usual costs of each.

### Decision cheat sheet

| Choice | Instead of… | One-line why |
|--------|-------------|--------------|
| PostgreSQL | MongoDB / SQLite alone | Real relations, indexes, constraints for a social feed app |
| Prisma | Raw SQL / Drizzle / TypeORM | Schema + migrations + typed queries with low ceremony |
| Zod | Manual checks / Joi / Yup | Runtime validation that mirrors TypeScript types |
| Fastify | Express / Nest / Next API routes | Fast, typed Node HTTP with plugins; API separate from UI |
| Redis + BullMQ | Cron-only / in-process timers / SQS | Durable job queue; API stays snappy |
| React + Vite | Next.js / Remix | Client dashboard first; simple SPA + proxy |
| TanStack Query | Redux Toolkit Query / SWR only | Infinite feed, cache, mutations out of the box |
| Zustand | Redux / Context-only | Tiny store for UI filters & auth session state |
| Tailwind | CSS Modules / styled-components | Speed of iteration for a dense product UI |
| pnpm + shared package | Separate repos / duplicated types | One contract for web + API |
| JWT in httpOnly cookie | localStorage Bearer / sessions in Redis | Secure-by-default for a same-site SPA |
| OpenAI SDK + mock provider | Hard-coded vendor / always-on LLM | Real summaries when keyed; local dev without a bill |
| rss-parser + Cheerio | Headless browser (Playwright) | Enough for feeds/digests; far cheaper to run |

---

### PostgreSQL

**Why**

- Gathr is **relational by nature**: a user owns sources; sources own articles; many users save the same article shape; follows, claps, and notifications all need foreign keys.
- We lean on **unique constraints** (e.g. one save per user per article, unique URL per source) and **indexes** (importance, published date, category) for feed queries.
- Arrays / JSON columns (interests, muted keywords, behavior profile blobs) give flexibility without abandoning SQL.
- Mature backups, hosting, and ops story for anything beyond a toy app.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Strong consistency and joins for feed assembly | Schema changes need migrations; less “just dump a document” |
| Excellent filtering/sorting for ranked feeds | Horizontal scale is harder than a pure document store (we’re nowhere near that limit) |
| One database for almost everything (simpler MVP) | Not ideal if we later need a dedicated search engine (Postgres `ILIKE` search is fine for now, not Elastic-grade) |

**Why not Mongo?** Flexible documents sound nice for “articles,” but mutes, follows, uniqueness, and “articles from sources I follow + writers I follow” are awkward without fighting the data model. **Why not SQLite alone?** Great for single-user demos; weaker for concurrent multi-user + worker writes we already have.

---

### Prisma

**Why**

- One `schema.prisma` is the **source of truth** for models and enums.
- `migrate` keeps local and prod schemas aligned.
- Generated client gives **typed** `prisma.article.findMany(...)` — fewer stringly-typed SQL bugs.
- Fits a TypeScript monorepo where the API team moves fast on features (auth, social, digests) without hand-writing every join type.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Fast feature velocity; readable service code | Complex feed queries can get verbose; occasional need for raw SQL |
| Migrations are first-class | Migration history must be respected; no “edit prod by hand” |
| Great DX for CRUD and relations | Not the thinnest abstraction — some teams prefer Drizzle/Kysely for SQL-shaped control |
| Enums mirror product language | Prisma enums live in the DB schema; shared TS enums in `@gathr/shared` must stay in sync by convention |

---

### Zod

**Why**

- HTTP input is untrusted. Zod schemas on routes reject bad `feed`, `page`, passwords, etc. **before** services run.
- `z.infer<>` keeps **runtime checks and TypeScript types** aligned — one definition, not two that drift.
- Clear `VALIDATION_ERROR` responses for the UI.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Safer API surface | Slight duplication vs shared DTO types (we parse at the boundary; services use TS types) |
| Composable schemas | Another dependency to learn; over-validation can feel noisy on tiny endpoints |
| Better than ad-hoc `if (!body.email)` | Doesn’t replace domain rules (e.g. “need username to publish”) — those stay in services |

**Why not Fastify’s JSON Schema alone?** Zod is more natural in a TS-first codebase and matches how we already think about types. **Why not Yup?** Zod’s inference and ecosystem fit our stack better today.

---

### Fastify (API) instead of Express / Nest / full-stack Next

**Why**

- Lightweight **Route → Service → Prisma** layout without Nest’s module ceremony.
- Strong TypeScript story and a plugin model (`cors`, `cookie`, Prisma decorator).
- Keeps the **API as its own process** — same code path for the SPA, future Chrome extension, or mobile client.
- Performance headroom and sensible defaults (we also raise body limits for My Space cover data URLs).

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Clear separation from the React app | Two processes to run in dev (`web` + `api`) |
| Easy to reason about REST `/api/v1` | No server-rendered HTML / React Server Components from the API |
| Less magic than Nest | You assemble auth, errors, and structure yourself (we did — deliberately) |

**Why not Next.js API routes / server actions?** Possible for an MVP, but ingestion workers, long fetch jobs, and a clean public API boundary fit a dedicated Fastify app better. The SPA can stay a Vite app without adopting a full meta-framework.

---

### Redis + BullMQ

**Why**

- Fetching every active source is **slow and bursty**. Doing it only inside HTTP requests would time out or block the API.
- BullMQ gives a **named queue**, retries, and a separate **worker process**.
- Redis is optional for “click around the app,” required for “keep feeds fresh in the background.”
- Same pattern later for digests and behavior refresh.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| API stays responsive | Extra moving part (Redis) to run and monitor |
| Jobs survive process restarts better than bare `setInterval` in the API | Scheduler today is still `setInterval` *inside the worker* (simple, not distributed cron) |
| Graceful degrade if Redis is down | Without the worker, feeds only update on create/manual refresh |
| Familiar ops model | At huge scale you’d want rate limits, per-source schedules, and maybe a cloud queue — not needed yet |

**Why not only node-cron in the API?** Mixing HTTP and heavy ingest in one process couples failures and makes deploys harder. **Why not SQS/Cloud Tasks yet?** Redis + BullMQ is enough for local/prod MVP without cloud lock-in.

---

### React + Vite (SPA)

**Why**

- Gathr is a **logged-in dashboard** (feed, filters, modals, reader) — classic SPA territory.
- Vite is extremely fast for local UI work.
- React ecosystem covers infinite scroll, editors (MDXEditor), and rich client state.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Snappy UI once loaded | SEO for public profiles is weaker than SSR (acceptable for an app-first product) |
| Clear FE/BE split | Need CORS/cookie care and a proxy in dev |
| Easy deploy as static assets + API | No shared React tree on the server |

---

### TanStack Query + Zustand

**Why**

- **TanStack Query** owns server state: caching `GET /articles`, infinite pages, optimistic save/favourite, refetch on focus.
- **Zustand** owns client chrome: feed mode, category chips, theme, modal open — sync and local, no need for Redux boilerplate.
- Splitting “server cache” vs “UI toggles” keeps each tool in its sweet spot.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Less hand-rolled loading/error glue | Query keys must stay disciplined or you get stale UI |
| Optimistic updates feel instant | Optimistic bugs need careful rollback |
| Zustand is tiny | Easy to accidentally put server data in Zustand (we try not to) |

**Why not Context for everything?** Re-renders and prop drilling get painful for feed filters. **Why not Redux?** Heavier than we need for filters + session user.

---

### Tailwind CSS

**Why**

- Dense product UI (sidebar, cards, reader, settings) changes often; utility classes ship UI quickly.
- Design tokens via CSS variables support light/dark without a second stylesheet empire.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Fast iteration | Class strings can get long; needs conventions |
| Consistent spacing/color once tokens exist | Not a component library by itself (we build our own pieces) |

---

### pnpm workspaces + `@gathr/shared`

**Why**

- Web and API must agree on `FeedMode`, cookie name, category slugs, API shapes.
- One package beats copy-paste types that rot.
- pnpm keeps installs strict and disk-light in a monorepo.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Contract stays honest | Shared package can become a junk drawer if uncurated |
| Atomic changes across FE/BE in one PR | Tooling must understand workspaces (we use pnpm filters) |

---

### Auth: JWT in an httpOnly cookie (`jose` + `bcryptjs`)

**Why**

- **httpOnly cookie** → JavaScript can’t steal the token via XSS as easily as `localStorage`.
- **JWT** → API is still mostly stateless (no server session table for every request).
- **bcrypt** → passwords never stored in plain text.
- Works cleanly with the Vite proxy / same-site SPA setup.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Good default security for browser apps | Cookie + CORS/`credentials` must be configured carefully |
| No Redis session store required for auth | Logout is “delete cookie”; true instant revocation needs a denylist or short TTL + refresh design |
| Simple for MVP | Mobile/native clients often prefer Bearer headers — we’d add a parallel path later |

---

### OpenAI SDK + provider abstraction

**Why**

- Summaries are valuable but **must not block local development**.
- `AiProvider` interface + OpenAI implementation + **mock** means ingest always can complete.
- Compatible base URL supports alternate vendors later.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Real quality when keyed | Cost and latency per article at scale |
| Mock keeps CI/dev green | Mock summaries ≠ production quality — easy to forget the key |
| Swappable vendor | Prompt/JSON parsing is still app code we maintain |

---

### rss-parser + Cheerio (not a headless browser)

**Why**

- Most valuable sources expose **RSS/Atom** or simple HTML.
- Digest expansion and listing scrapes need HTML parsing, not a full browser.
- Far less CPU/RAM than Playwright for every fetch.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Cheap, fast ingestion | JS-heavy or bot-walled sites fail (we surface `ERROR` / validation messages) |
| Good enough for DIRECT/DIGEST/LISTING v1 | Some sites will eventually need a browser or official API |
| Simple deployment | HTML scrapers are brittle when sites redesign |

---

### TypeScript everywhere

**Why**

- Shared language across web, API, worker, and `packages/shared`.
- Catches a large class of contract bugs before runtime.

**Trade-offs**

| Upside | Downside |
|--------|----------|
| Safer refactors | Build/generate steps (`tsc`, `prisma generate`) |
| Better editor autocomplete | Types aren’t a substitute for Zod at the HTTP boundary |

---

### Design principles behind the stack

1. **Relational truth in Postgres** — social + feed data hates fake “schemaless” shortcuts.
2. **Typed boundaries** — Prisma at the DB, Zod at HTTP, shared types between apps.
3. **Separate the slow path** — workers for fetch/digest/rerank; HTTP for user actions.
4. **Degrade gracefully** — no Redis / no OpenAI key still yields a usable app.
5. **Boring tech** — prefer tools with big communities over clever one-offs.

When we outgrow something (e.g. Postgres full-text → dedicated search, BullMQ → managed queue, SPA → SSR for public profiles), the boundaries above are meant to make that swap local, not a rewrite.

---

## Related docs

- [FEATURES.md](./FEATURES.md) — what users can do today  
- [EXTRACTION_ENGINE.md](./EXTRACTION_ENGINE.md) — DIRECT / DIGEST / LISTING  
- [RANKING_SYSTEM.md](./RANKING_SYSTEM.md) — score ingredients  
- [FEED_BACKLOG.md](./FEED_BACKLOG.md) — shipped vs planned feed work  
- [ARCHITECTURE.md](./ARCHITECTURE.md) — older technical architecture notes (some sections predate auth/social; prefer this guide for the current end-to-end story)

---

*Last updated: August 2026*
