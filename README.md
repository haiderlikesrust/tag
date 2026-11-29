# LiquidX

Landing page, privacy policy and AI service for **LiquidX**, a Chrome extension that adds Long and Short buttons to every $cashtag on X and places the orders on Hyperliquid.

LiquidX is an independent tool. It is not affiliated with, endorsed by or sponsored by X Corp. or Hyperliquid.

## Layout

```
site/index.html     landing page
site/privacy.html   privacy policy (served at /privacy)
site/styles.css     styles (soft minimalist: warm paper, one sage accent)
site/main.js        brand links, nav highlight, hero demo
site/assets/        logo.svg, hero background (stage.jpg), share image (og.jpg)
site/Dockerfile     nginx (non-root) serving the site on port 4973
site/nginx.conf     security headers, clean URLs, /healthz
api/                AI service behind /api/why
```

## Before you launch

The site ships with nothing pointing at an address that doesn't exist yet. Fill these in when you have them:

- **Links:** set `github` (`owner/repo` of the extension), `x` (handle) and, once approved, `chromeStoreUrl` in the `SITE` block at the top of `site/main.js`. Until `github` or `chromeStoreUrl` is set, the install button reads "Download coming soon" and the GitHub and X links stay hidden.
- **X handle for link previews:** once the X account exists, add the `twitter:site` tag noted in the `<head>` of `site/index.html`.
- **Demo profile picture:** save it as `site/assets/avatar.png`. Until then the demo post shows a plain gradient circle.
- **Token (optional):** set `token.ticker` and `token.address` in the same `SITE` block to show a contract-address box under the hero and a line in the footer. Leave it empty for no token.

## Preview locally

```bash
py -m http.server 4973 --directory site
```

Then open http://localhost:4973 (use http://localhost:4973/privacy.html locally; nginx serves it as /privacy in production).

## Deploy

Dokploy builds `site/Dockerfile` on every push to `main` that changes `site/**`, and serves it on liquidx.fast, container port 4973, with HTTPS from Let's Encrypt.

When you change `styles.css` or `main.js`, bump the `?v=` number on their tags in both HTML files.

## AI service (`api/`)

`POST /api/why` explains a coin's recent move for the extension's optional "Why is it moving?" button. It's a small dependency-free Node server:

- **Market data:** fetched from Hyperliquid by the server itself (price changes, biggest hourly move, volume spike, open interest, funding, BTC comparison). It never trusts numbers sent by clients.
- **Posts:** the extension sends up to 8 public posts on screen that mention the coin. They're treated as untrusted: only real x.com post links are kept, and links and wallet or contract addresses are scrubbed from the text before it reaches the model.
- **Model:** called through OpenRouter. Output is plain text, scrubbed again, and sources map back only to the posts that were sent.
- **Cost controls:** answers are cached per coin for 5 minutes, there are per-IP limits (6/min, 80/day), a global daily cap on model calls, and only JSON requests are accepted, so random web pages can't spend credit.

### Deploy on Dokploy

Create a second application in the same project:

- **Build path:** `/api`, Dockerfile `Dockerfile`, watch path `api/**`
- **Domain:** `liquidx.fast`, path `/api` (leave Strip Path off), container port `4975`, HTTPS on
- **Environment:**
  - `OPENROUTER_API_KEY`: required; set it only in Dokploy, never commit it
  - `OPENROUTER_MODEL`: optional, defaults to `anthropic/claude-haiku-5.5`
  - `SITE_URL`: optional, the site's URL, `https://liquidx.fast`; sent to OpenRouter to identify the app
  - `DAILY_MODEL_CALLS`, `PER_IP_PER_MIN`, `PER_IP_PER_DAY`: optional limits

Check it at https://liquidx.fast/api/health. `"configured": true` means the key is set.

### Run locally

```bash
cd api
```

```bash
MOCK_LLM=1 node server.mjs
```

`MOCK_LLM=1` uses real Hyperliquid data with a stand-in for the model, so no key is needed.
