# Gathr — What the app can do

A plain-English guide to everything Gathr supports today.

Gathr is your personal reading hub. You add blogs, newsletters, and other sources; Gathr pulls their articles into one place, helps you decide what to read, and lets you save, write, and follow other people.

---

## Getting started

- Create an account with email and password
- Log in and log out
- Reset your password if you forget it
- Change your password later from your profile
- After signup, pick topics you care about (at least three) so the feed can start learning what you like
- **Chrome extension** (load unpacked from `apps/extension`) — log in and bookmark the current page in one click; right-click a page or link → Bookmark in Gathr

Google and Apple sign-in are shown but not available yet.

---

## Your profile

- Set your display name, username, short bio, and profile photo
- Update the topics you’re interested in anytime
- Mute words or phrases you don’t want to see in your feed
- Switch between light and dark appearance
- Share a public profile page (once you have a username) so others can find your writing

---

## Your feed

Your home screen is a single feed of articles from sources you follow — plus writing from people you follow.

**Ways to view the feed**

- **Following** — newest items from your sources
- **For You** — ordered by what seems most relevant to your interests and reading habits
- **Unread** — things you haven’t finished yet

**Other feed tools**

- Filter by category (for example AI, Startups, Papers)
- Filter by a specific source
- Search for articles (and people) from the search box
- Sort by “most relevant” or “newest”
- **Today’s digest** — a short, collapsible list of top unread picks for the day (starts closed; open it when you want a quick rundown)
- When several sources cover the same story, Gathr can group them so you see one card and expand to read other outlets
- Fresh items can show a “New” label

---

## Reading articles

- Open articles inside Gathr (title, author, cover image, and body when available)
- See a short AI summary and a “why it matters” line to decide if it’s worth your time
- Open the original page on the web if you want the source site
- Bookmark or favourite while reading
- A progress bar tracks how far you’ve scrolled so unfinished pieces show up in Unread

If full text can’t be pulled in, you’ll still get a preview or excerpt.

---

## Bookmarks & favourites

- **Bookmark** anything from the feed to read later
- **Favourite** (star) pieces you want quick access to
- Paste any link to save it, even if it isn’t from a source you follow
- Save the current browser tab via the **Chrome extension** (login once, pick or create a category, then one-click or context-menu bookmark)
- Add a personal note on saved or favourited items
- Browse all bookmarks or favourites from the sidebar, including by category

---

## Sources (what you follow)

Sources are the blogs, newsletters, feeds, and sites Gathr checks for new articles.

- Add a source by pasting a URL — Gathr previews it and shows sample articles before you confirm
- Edit name, category, how often to check, and how long to keep articles
- Refresh a source right away
- **Mute** a source to hide its articles without deleting it
- **Boost** a source so its articles rank higher in For You
- Fix or reactivate a source if fetching starts failing
- Delete sources you no longer want

You can organize sources with categories — built-in ones (like AI or Frontend) plus your own custom categories.

---

## My Space (your writing)

- Write your own pieces in a simple editor (Markdown supported)
- Keep drafts private, then publish when ready
- Add a cover image (upload, search Unsplash, or pick a random one)
- Assign a category
- Published writing appears on your public profile
- You need a username before you can publish

---

## People & social

- Search for other writers
- See suggested writers and people you already follow in the sidebar
- Follow or unfollow from someone’s profile
- On public articles: clap, leave comments, reply to comments, and like comments
- Save or favourite someone else’s published piece into your own library

---

## Notifications

- Bell icon with an unread count
- Alerts for things like claps, comments, replies, new followers, someone you follow publishing, and new articles from your feeds
- Tap a notification to jump to the article or person
- Mark one or all as read, or clear them

---

## How Gathr decides what to show you

You don’t need to manage this — it happens in the background:

- Newer and higher-quality sources tend to rise
- Your interest topics matter more in **For You**
- What you open, finish, save, and favourite quietly improves ranking over time
- Boosted sources get a lift; muted sources and muted keywords stay out of the way
- Today’s digest uses the same “what’s worth reading” idea for a short daily shortlist

---

## Not in the app yet

These may appear in the product someday, but they are **not** supported today:

- Google / Apple login
- Chat with your feed, highlights export, offline/PWA, and voice features
- Topic boards (saved custom feed views) — removed
- Suggested sources (interest-based discovery) — deferred until LLM-backed discovery
- Chrome extension follow-as-source (bookmark save is available via load-unpacked extension)

---

## Related docs (more technical)

- [HOW_GATHR_WORKS.md](./HOW_GATHR_WORKS.md) — end-to-end guide (frontend → API → DB → workers)
- [ARCHITECTURE.md](./ARCHITECTURE.md) — older system design notes
- [RANKING_SYSTEM.md](./RANKING_SYSTEM.md) — how ranking works under the hood
- [EXTRACTION_ENGINE.md](./EXTRACTION_ENGINE.md) — how article content is pulled from sources
