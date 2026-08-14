# Gathr

An AI-powered knowledge hub that gathers articles, bookmarks, and your own writing — with space for groups and any category you care about.

## Stack

- **Frontend:** React, TypeScript, Vite, TailwindCSS, TanStack Query, Zustand
- **Backend:** Fastify, PostgreSQL, Prisma, Redis, BullMQ
- **AI:** OpenAI-compatible API (mock summarizer when no API key)

## Getting started

### Prerequisites

- Node.js 20+
- pnpm
- PostgreSQL 16+ (installed locally)
- Redis 7+ (installed locally, optional for background jobs)

### Install Postgres and Redis (macOS)

```bash
brew install postgresql@16 redis
brew services start postgresql@16
brew services start redis
```

Create the database:

```bash
createdb ai_tech_radar
```

Update `DATABASE_URL` in `.env` if your local Postgres user/password differs from the default in `.env.example`.

### Setup

```bash
pnpm install
cp .env.example .env
cp .env.example apps/api/.env
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

- Web dashboard: http://localhost:5173
- API: http://localhost:3001/api/v1
- Health check: http://localhost:3001/api/v1/health

### Background worker

Requires Redis running locally:

```bash
pnpm dev:worker
```

The API and dashboard work without Redis. Background source fetching is skipped if Redis is unavailable.

## Project structure

```
apps/web      — React dashboard
apps/api      — Fastify REST API + BullMQ worker
packages/shared — Shared TypeScript types
```

## API endpoints

### Auth
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET|PATCH /api/v1/users/me`
- `GET|PATCH /api/v1/users/me/preferences`

### App
- `GET /api/v1/articles`
- `GET /api/v1/articles/:id`
- `POST /api/v1/articles/:id/save`
- `DELETE /api/v1/articles/:id/save`
- `GET /api/v1/sources`
- `POST /api/v1/sources/preview`
- `POST /api/v1/sources`
- `PATCH /api/v1/sources/:id`
- `DELETE /api/v1/sources/:id`
- `GET /api/v1/health`

## MVP notes

- Email/password auth with JWT httpOnly cookies (see [docs/USER_AUTH_LOGIN.md](docs/USER_AUTH_LOGIN.md))
- Demo login after seed: `demo@aitechradar.local` / `demo1234`
- Mock AI summarizer used when `OPENAI_API_KEY` is not set
- GitHub Trending and Reddit use mock data until full parsers are added
- Chrome extension planned for later; APIs are extension-ready
- Google/Apple SSO placeholders in the UI (not wired yet)
