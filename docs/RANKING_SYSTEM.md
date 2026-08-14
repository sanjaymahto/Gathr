# How Gathr Ranks Articles

---

## The problem in one sentence

When lots of stories arrive at once, Gathr needs to decide:  
**which ones should float to the top of your feed?**

That’s what the ranking system does. It gives every article a score called **`importanceScore`** (a number from about 0 to 1). Higher = more likely to show up first when you sort by importance.

---

## Think of a school talent show

Imagine 100 kids want to perform. You can’t watch them all at once, so a judge scores each kid on a few fair rules:

1. **How fresh is it?** (Did they just arrive, or is this yesterday’s act?)  
2. **Where did they come from?** (A famous stage vs a random hallway)  
3. **Is the crowd already buzzing?** (Popularity)  
4. **Do *you* care about this kind of act?** (Your interests)

Gathr’s ranking judge uses the same idea for articles.

---

## The four ingredients of the score

Every article’s score is a **recipe** with four ingredients. Some ingredients matter a bit more than others.

```
importanceScore =
    Freshness   × 30%
  + Source quality × 25%
  + Popularity  × 20%
  + Your interests × 25%
```

### 1. Freshness (30%) — “Is it still warm?”

Newer articles score higher. Older ones slowly cool down.

- Brand new → close to full points  
- About 2 days old → roughly half  
- Very old / no date → low score  

Think of it like pizza: hot pizza beats cold pizza, even if both are good.

### 2. Source quality (25%) — “Who brought this story?”

Not every door is equal. Ranking does **not** score each platform by name.
Instead, every concrete source type (Hacker News, RSS, YouTube, …) maps into a
**generic quality class**, and the class carries the score:

| Quality class | Rough vibe | Score | Examples today |
|---------------|------------|-------|----------------|
| Research | Papers & serious scholarship | 0.9 | arXiv |
| Community | Busy discussion platforms | 0.85 | Hacker News, Reddit |
| Code | Projects & repositories | 0.8 | GitHub |
| Curated | Blogs, feeds & digests | 0.75 | RSS, Newsletter |
| Media | Video / audiovisual | 0.65 | YouTube |
| Web | Generic sites | 0.6 | Website |
| Personal | You added it yourself | 0.5 | Manual |

New platforms only need a class assignment (e.g. Lobsters → Community,
Product Hunt → Community, a podcast host → Media).  
So a fresh Community story often beats a random Web page from last week — all else equal.

### 3. Popularity (20%) — “Is anyone already talking about it?”

Some sources tell Gathr how hot an item is (for example Hacker News has upvotes → turned into a popularity number).

If we don’t know, Gathr assumes a middle score (0.5) so the article isn’t unfairly punished.

### 4. Your interests (25%) — “Is this your kind of thing?”

When you sign up, Gathr remembers categories you care about (AI, Frontend, Startups, and so on).

- Article category **matches** your interests → full interest points (1.0)  
- Article category **doesn’t match** → half points (0.5)

So if you love AI, an AI article climbs higher than a random General piece — even if both are equally fresh.

---

## When does ranking happen?

Right after Gathr finds a new article (from RSS, digests, listings, etc.):

```
Find article → Not a duplicate? → Rank it → Save score → Summarize → Show in feed
```

The score is stored on the article as **`importanceScore`**.  
Your feed can sort by:

- **Importance** (default) — highest score first  
- **Date** — newest publish time first  

---

## Tiny example

Imagine two articles land at the same time:

| | Article A | Article B |
|--|-----------|-----------|
| Age | 1 hour old | 1 hour old |
| Source | Hacker News | Random website |
| Popularity | High | Unknown (middle) |
| Category | AI (you like AI) | GENERAL (you didn’t pick it) |

Article A wins almost every ingredient → it floats higher.  
That’s ranking: **not magic, just a fair weighted mix.**

---

## What ranking is *not*

- It is **not** AI deciding “this is deep / shallow.” (Summaries are a separate step.)  
- It does **not** re-score every article every second (score is set when the article is ingested).  
- It does **not** mean “most important to the whole internet” — it’s **important for this mix of freshness, source, buzz, and *your* interests**.

---

## Words grown-ups use (decoded)

| Fancy word | Kid meaning |
|------------|-------------|
| **`importanceScore`** | The number that decides how high a story sits in the “important” feed |
| **Freshness** | How new the story is |
| **Source quality** | How trusted / strong that **quality class** usually is (Research, Community, …) |
| **Quality class** | A generic bucket that many platforms share for ranking |
| **Popularity** | How much buzz the story already has |
| **Interested categories** | The topics you said you care about |
| **Weighted score** | Mixing ingredients where some count more than others |

---

## Where this lives in the code

- Brain: [`apps/api/src/services/RankingService.ts`](../apps/api/src/services/RankingService.ts)  
- Used when ingesting sources: [`SourceService.ingestSource`](../apps/api/src/services/SourceService.ts)  
- Feed sorting: [`ArticleService`](../apps/api/src/services/ArticleService.ts) (importance vs date)

---

## Success looks like this

- Your feed doesn’t feel like a random pile.  
- Fresh + on-topic + strong sources rise up.  
- You can still flip to “sort by date” when you just want newest-first.

That’s the ranking system: **a simple judge with four rules, so the best-fitting stories get the front of the stage.**
