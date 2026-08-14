# How Gathr Finds Articles (The Extraction Engine)

---

## The problem in one sentence

Newsletters and websites are like **treasure chests**.  
Some chests have one treasure. Others have a **list of treasure maps** pointing to other places.  
Gathr needs to open the chest the right way so you get **real article links**, not just the chest itself.

---

## Why “just paste a link” wasn’t enough

Imagine you want comics from a comic book club.

You give Gathr the club’s **front door address** (like `https://tldr.tech`).

Without a smart helper, Gathr might:

1. Stand at the front door and shrug, or  
2. Bring you the **whole club newsletter** instead of each comic story inside it.

That’s why we built an **extraction engine** — a helper that knows *how* to look for stories depending on the club.

---

## Think of three kinds of treasure chests

Gathr uses three modes. Each mode is a different way to hunt for articles.

### 1. DIRECT — “The story is right here”

**Like:** Lenny’s Newsletter, ByteByteGo, Pragmatic Engineer

These sites publish their own articles.  
Their RSS feed (a special “what’s new” list) already points to each story.

```
Front door → What’s New list → Story A, Story B, Story C
```

Gathr reads the list and saves those story links. Done.

---

### 2. DIGEST — “This is a bag of treasure maps”

**Like:** TLDR, JavaScript Weekly, Better Dev, Console.dev

These newsletters don’t write every article themselves.  
Each issue is more like a **backpack full of links** to cool stuff elsewhere.

```
Front door → Newsletter issue → Link, Link, Link → Real articles on other sites
```

Gathr:

1. Opens the latest issue  
2. Collects the outbound links  
3. Throws away junk (unsubscribe, social share, ads-ish noise)  
4. Follows sneaky “tracking” shortcuts (like JavaScript Weekly’s `/link/...` doors) to the **real** destination  
5. Grabs the title/description from each article page  

So in your feed you open **the actual article**, not just “TLDR Issue #123”.

---

### 3. LISTING — “Browse the shelf”

**Like:** Every, This Week in Startups (Beehiiv)

Some places don’t give Gathr a clear “what’s new” list (or it doesn’t work well).

So Gathr walks into the **homepage / archive**, looks at the shelves, and picks links that look like articles (paths like `/p/...`).

```
Homepage shelf → Article cards → Real posts
```

---

## The “cheat sheet” of famous clubs

When you paste a homepage we already know (TLDR, Lenny’s, etc.), Gathr checks a **known-feed registry** — like a little notebook:

> “Oh, that’s TLDR Tech → use this RSS URL → use DIGEST mode.”

You don’t have to find the secret RSS address yourself.

If Gathr doesn’t know the site, it still tries:

1. Find an RSS / Atom feed on the page  
2. Try common doors like `/feed` or `/rss.xml`  
3. If nothing works → try LISTING (browse the shelf)

---

## What happens after articles are found?

Once Gathr has real article URLs, the rest of the app does its usual magic:

1. **Dedupe** — “Did we already save this story?” (no doubles)  
2. **Rank** — “How important does this look?”  
3. **Summarize** — AI writes a short “what’s this about?”  
4. **Show in your feed** — you read, save, clap, etc.

The extraction engine’s only job is step zero: **get the right hyperlinks**.

---

## Tiny picture of the whole flow

```
You paste a website
        │
        ▼
  Do we know this club?
   Yes → pick mode + feed
   No  → hunt for RSS, else browse shelf
        │
        ▼
   ┌────┴────┬────────────┐
   ▼         ▼            ▼
 DIRECT    DIGEST      LISTING
 (stories) (maps)      (shelves)
   │         │            │
   └────┬────┴────────────┘
        ▼
  Real article links
        ▼
  Rank → Summarize → Your feed
```

---

## Words grown-ups use (decoded)

| Fancy word | Kid meaning |
|------------|-------------|
| **Source** | A club / newsletter / website you follow |
| **RSS feed** | A “what’s new” shopping list websites publish |
| **Extraction** | Pulling the useful bits out (the article links) |
| **Digest** | A newsletter that mostly shares *other people’s* links |
| **Outbound link** | A door that leads to a different website |
| **OG scrape** | Peeking at a page’s title & description tags |
| **Dedupe** | Throwing away copies of the same story |

---

## What this does *not* do (yet)

- It doesn’t read every article’s full book-length text into the database (it grabs titles, excerpts, and links).  
- It doesn’t need you to forward newsletter emails.  
- It doesn’t use a pretend robot browser for v1 — plain page fetching + RSS is enough for these sites.

---

## How we decide a URL will yield articles

When you paste a URL in Add Source, Gathr runs a **validator** (`SourceUrlValidator`) before you can continue.

**Market-aligned rule (Feedly / Inoreader style):** a URL is valid only if we find a **real feed** (RSS/Atom), a **known digest**, a **curated known listing** source, or a **platform API** (e.g. Hacker News). Random homepage scrapes (Google, storefronts) are **rejected**.

```
Paste URL
   │
   ▼
Parse URL ──invalid──▶ INVALID_URL
   │
   ▼
Known site / platform heuristics (Medium, Substack, TLDR, curated LISTING, …)
   │
   ▼
Discover RSS/Atom (page <link> tags + /feed, /rss.xml, …)
   │
   ├── No feed & not curated LISTING / platform ──▶ NEEDS_RSS (stop; do not scrape storefront)
   │
   ▼
Fetch via DIRECT / DIGEST / known LISTING only  (never mock placeholders)
   │
   ▼
Quality filter (drop Cloudflare “Just a moment”, sitemap, bare hostname titles, …)
   │
   ├── ≥1 real article ──▶ OK (preview list + optional “Using feed: …”)
   └── none ──▶ BLOCKED | EMPTY_FEED | NO_ARTICLES | JUNK_ONLY | NEEDS_RSS
```

**Quality rules (reject as junk):**

- Challenge / bot-wall titles (`just a moment`, `attention required`, `cloudflare`, …)
- Infra paths/titles (`sitemap`, `robots.txt`, `cdn-cgi`)
- Title equals the site hostname or bare “Medium”
- Listing result that is only the homepage URL itself

Mocks like “Latest from example.com” are **never** counted as success for validation.
Opportunistic LISTING on unknown sites is **never** counted as success either.

---

## Success looks like this

- Paste `https://tldr.tech` → preview shows **individual news stories**, not only the digest issue.  
- Paste a Substack like Lenny’s → you see **their own posts**.  
- Curated sites without a public feed (known LISTING entries) still show articles from the archive shelf.  
- Paste Google / a storefront homepage → **NEEDS_RSS** (rejected; not a fake preview).  
- Paste a blocked or empty page → wizard clearly says it **won’t** yield articles.

That’s the extraction engine: **open the right chest the right way, and bring home the real treasure links.**
