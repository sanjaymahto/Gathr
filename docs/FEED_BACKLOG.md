# Gathr — Feed Aggregator Backlog

Concrete feature backlog for feed-aggregator capabilities, mapped to existing APIs and models.

**Related:** [HOW_GATHR_WORKS.md](./HOW_GATHR_WORKS.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [RANKING_SYSTEM.md](./RANKING_SYSTEM.md)

---

## Already shipped

| Capability | Surface |
|---|---|
| Multi-source ingest + RSS preview | `POST /sources/preview`, `POST /sources`, `POST /sources/:id/refresh` |
| Unified feed + filters | `GET /articles` (`category`, `saved`, `favorite`, `unread`, `sourceId`, `q`, `sort`) |
| Importance ranking | `importanceScore` + `RankingService` |
| AI summary | `ArticleSummary` (`summary`, `whyItMatters`) |
| Save / favorite / note / read progress | `/articles/:id/save\|favorite\|read\|progress\|opened\|note` |
| Preferences | `UserPreference.interestedCategories` |
| Digest newsletter expansion | `DigestExpanderService` |
| Social light | clap, comments, follows |

---

## MVP (now)

Goal: better **what to read now** using existing surfaces.

| # | Feature | Status | Build on | Work |
|---|---|---|---|---|
| 1 | **For You / Following / Unread tabs** | Done | `GET /articles`, `RankingService` | `feed=following\|foryou\|unread`; interest→category mapping; UI tabs |
| 2 | **Unread across all articles** | Done | `UserArticleRead` | `unread` works on main feed (not only bookmarks) |
| 3 | **Mute keywords / sources** | Done | `UserPreference` | `mutedKeywords[]`, `mutedSourceIds[]`; filter in `ArticleService` |
| 4 | **Source boost / pin** | Done | `Source.boost` | Boost folds into ranking (`SOURCE_BOOST_MULTIPLIER`) |
| 5 | **Source health** | Done | `SourceStatus` | Consecutive failures → `ERROR`; UI Fix / Reactivate |
| 6 | **Reader polish** | Done | `Article.content` | Prefer full content; scroll progress; stronger original CTA |
| 7 | **Richer summary card** | Done | `ArticleSummary` | Surface `whyItMatters` on feed cards |

### MVP API deltas

```
GET  /articles?feed=following|foryou|unread
PATCH /users/me/preferences   += mutedKeywords, mutedSourceIds   (items 3+)
PATCH /sources/:id            += boost                           (item 4)
GET  /sources                 += health fields                   (item 5)
```

---

## v1.1 (next)

Goal: less noise, more discovery.

| # | Feature | Status | Build on | Work |
|---|---|---|---|---|
| 8 | Story clustering | Done | `storyGroupId`, title/URL match | Collapse same story; expand other sources |
| 9 | Suggested sources | Removed (defer to LLM) | — | Revisit with LLM / web search discovery |
| 10 | Daily digest | Done | ranked unread + summaries | Job + `GET /digests/today` + feed section |
| 11 | Topic boards | Removed | — | Dropped from product |
| 12 | Behavior → ranking | Done | opened / progress / save | `UserEvent` + affinity blend in `RankingService` |
| 13 | Chrome extension | Planned (skipped) | `POST /bookmarks` | One-click save URL |

### v1.1 API deltas

```
GET  /articles?grouped=true
GET  /digests/today
POST /events
GET  /behavior/profile
POST /behavior/refresh
```

---

## Later (v1.2+)

| Feature | Notes |
|---|---|
| Chat over feed / source discovery | FUTURE_AI Phase 5–7; includes LLM suggested sources |
| Highlights + Markdown/Notion export | New `Highlight` model |
| Feed rules engine | “If HN + tag=AI → boost” |
| Real GitHub/Reddit parsers | Replace mocks in `FeedFetcherService` |
| Offline / PWA | Cache reader content |
| Voice agent | After chat works |

---

## Build order

```
Week 1–2:  Mute + Unread UX + For You ranking (affinity)
Week 2–3:  Source health + boost + summary card UX
Week 3–4:  Reader polish → MVP done

Week 5–6:  Behavior events + smarter ranking
Week 6–8:  Clustering + suggested sources
Week 8–10: Digest + extension
```

## Decision rule

Ship anything that improves **signal per minute**. Defer chat, voice, and export until For You + mute + health feel solid.
