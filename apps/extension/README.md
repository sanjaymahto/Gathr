# Gathr Chrome extension

Manifest V3 extension for **login** and **one-click bookmark** of the current page.

## Load unpacked (dev)

1. Start the API (`pnpm dev` from the monorepo root).
2. Open `chrome://extensions`, enable **Developer mode**.
3. **Load unpacked** → select this folder: `apps/extension`.
4. Copy the extension **ID** from the card.
5. Add it to CORS in your root `.env` (comma-separated):

```bash
CORS_ORIGIN="http://localhost:5173,chrome-extension://YOUR_EXTENSION_ID"
```

6. Restart the API so it picks up the new origin.
7. Click the Gathr toolbar icon → log in with your Gathr email/password → **Bookmark in Gathr**.

You can also right-click a page or link → **Bookmark in Gathr**.

## How auth works

- Popup posts `POST /api/v1/auth/login` with `{ email, password, client: "extension" }`.
- API returns a JWT in `data.token` (SPA login without `client` does not).
- Token is stored in `chrome.storage.local` and sent as `Authorization: Bearer …`.
- `GET /auth/me` validates the session when the popup opens.

## Config

Default API base: `http://localhost:3001/api/v1` ([config.js](./config.js)).

To override, set `apiBaseUrl` in extension storage (e.g. from the service worker console):

```js
chrome.storage.local.set({ apiBaseUrl: 'http://localhost:3001/api/v1' })
```

## Notes

- Pick a category in the popup, or use **+ New category** to create one (same as the web app). Context-menu saves use the last selected category.
- Host permissions currently allow `localhost:3001` / `127.0.0.1:3001`. Add production hosts in `manifest.json` when you deploy.
