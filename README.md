# NorthPulse

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F5A623.svg)](LICENSE)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)

A fast, lightweight news aggregator that pulls RSS feeds from 30+ sources across 14 categories — politics, sports, tech, Nigeria, local Durham/Ontario news, and more — into a single clean interface. No database, no accounts, no tracking.

---

## Screenshot

> _Add a screenshot here — e.g. `docs/screenshot.png`_

```
+-------------------------------------------------+
|  NorthPulse           [Search…]          🌙     |
|  Home  Global  Canada  Toronto  Sports  Tech … |
+-------------------------------------------------+
|  GLOBAL                             See all →  |
|  [BBC card] [BBC card] [BBC card] [BBC card] → |
|                                                 |
|  TECH                               See all →  |
|  [TC card]  [TC card]  [TC card]  [TC card]  → |
+-------------------------------------------------+
```

---

## Features

- **14 news categories** — Global, Canada, Ontario, Toronto, Durham/Local, Business, Investment, Travel, Tech, Social, Nigeria, Sports, Entertainment, Politics
- **30+ RSS sources** — multiple feeds merged per category, deduplicated, sorted newest-first
- **Homepage rows** — each category displays as a single horizontally-scrollable card row; no wrapping
- **Full category pages** — click "See all" for the complete feed with excerpts
- **Real-time search** — searches all stories across every category simultaneously; lazy-loads on first keystroke
- **Dark mode** — warm charcoal-brown theme, persisted to `localStorage`
- **Comments system** — inline discuss panel on every card; comments stored in `localStorage`, no backend needed
- **Source favicons** — 16 px site icon shown beside each source name
- **20-minute auto-refresh** — content silently re-fetches without a page reload
- **Server-side caching** — feeds cached in memory for 20 minutes; stale cache served on fetch failure
- **Graceful degradation** — failed sub-feeds are skipped; the rest of the category still loads
- **Mobile responsive** — single-column layout on small screens; nav bar horizontally scrollable

---

## Tech Stack

| Layer | Technology |
|---|---|
| Server | Node.js + Express 4 |
| RSS parsing | `rss-parser` |
| HTTP (raw feeds) | `node-fetch` 2 |
| Frontend | Vanilla JS (no framework) |
| Storage | In-memory cache (server) + `localStorage` (client) |
| Styling | Plain CSS with custom properties |

---

## Installation

### Prerequisites

- [Node.js](https://nodejs.org/) **v18 or later**
- npm (bundled with Node.js)
- Git

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/your-username/northpulse.git
cd northpulse

# 2. Install dependencies
npm install

# 3. Start the server
npm start

# 4. Open in your browser
# http://localhost:3000
```

The server starts on port **3000** by default. Override with the `PORT` environment variable:

```bash
PORT=8080 npm start
```

---

## RSS Sources

| Category | Source | Feed URL |
|---|---|---|
| **Global** | BBC World | `https://feeds.bbci.co.uk/news/world/rss.xml` |
| **Canada** | CBC Top Stories | `https://www.cbc.ca/cmlink/rss-topstories` |
| **Ontario** | CBC Toronto | `https://www.cbc.ca/cmlink/rss-canada-toronto` |
| **Toronto** | Toronto Star | `https://www.thestar.com/search/?f=rss&t=article&c=news*&l=50&s=start_time&sd=desc` |
| **Durham/Local** | Durham Radio News | `https://www.durhamradionews.com/feed` |
| **Business** | Financial Post | `https://financialpost.com/feed/` |
| **Investment** | Yahoo Finance (S&P 500) | `https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EGSPC&region=US&lang=en-US` |
| **Travel** | The Guardian Travel | `https://www.theguardian.com/travel/rss` |
| **Tech** | TechCrunch | `https://techcrunch.com/feed/` |
| **Social** | BuzzFeed | `https://feeds.feedburner.com/BuzzFeed` |
| **Nigeria** | Vanguard News | `https://www.vanguardngr.com/feed/` |
| **Nigeria** | Daily Post Nigeria | `https://dailypost.ng/feed/` |
| **Nigeria** | Premium Times | `https://www.premiumtimesng.com/feed` |
| **Sports** | BBC Sport Football | `https://www.bbc.co.uk/sport/football/rss.xml` |
| **Sports** | ESPN Soccer | `https://www.espn.com/espn/rss/soccer/news` |
| **Sports** | ESPN General | `https://www.espn.com/espn/rss/news` |
| **Sports** | Fox Sports | `https://api.foxsports.com/v1/rss?partnerKey=zBaFxRyqKx9jnrlv` |
| **Entertainment** | Variety | `https://variety.com/feed/` |
| **Entertainment** | Rolling Stone | `https://www.rollingstone.com/music/music-news/feed/` |
| **Entertainment** | Deadline | `https://deadline.com/feed/` |
| **Entertainment** | Hollywood Reporter | `https://www.hollywoodreporter.com/feed/` |
| **Entertainment** | Pitchfork | `https://pitchfork.com/rss/news` |
| **Politics** | BBC Politics | `https://feeds.bbci.co.uk/news/politics/rss.xml` |
| **Politics** | Politico | `https://rss.politico.com/politics-news.xml` |
| **Politics** | Toronto Star Politics | `https://www.thestar.com/politics.rss` |
| **Politics** | Global News Canada | `https://globalnews.ca/politics/feed/` |
| **Politics** | The Hill | `https://thehill.com/rss/syndicator/19109` |

---

## Adding or Changing RSS Feeds

All feeds are declared in the `CATEGORIES` array near the top of `server.js`. Each entry supports a single URL (`url`) or multiple URLs (`urls`). When multiple URLs are provided, their stories are fetched in parallel, merged, deduplicated by link, and sorted newest-first.

**Single-source category:**

```js
{ id: 'tech', label: 'Tech', url: 'https://techcrunch.com/feed/' },
```

**Multi-source category:**

```js
{
  id: 'nigeria',
  label: 'Nigeria',
  urls: [
    'https://www.vanguardngr.com/feed/',
    'https://dailypost.ng/feed/',
    'https://www.premiumtimesng.com/feed',
  ],
},
```

**To add a new category**, append an entry to the array and restart the server — the nav bar and homepage populate automatically from the `CATEGORIES` list.

**Feed failure handling:** if a URL times out or returns an error, that sub-feed is silently skipped. The category still appears if at least one source succeeds. Stale cached results are served during failures.

---

## Project Structure

```
northpulse/
├── server.js          # Express server — RSS fetching, caching, API routes
├── package.json       # Dependencies and start script
├── README.md          # This file
└── public/
    └── index.html     # Complete single-page frontend (vanilla JS + CSS)
```

### Key internals

**`server.js`**

| Function | Purpose |
|---|---|
| `fetchFeed(category)` | Fetches all URLs for a category, merges and caches results |
| `parseSingleUrl(url, id)` | Parses one RSS URL; applies XML sanitisation for malformed feeds |
| `normaliseItem(item, feed, cat)` | Maps raw RSS fields to the app's item schema |
| `fetchAllFeeds()` | Runs all categories in parallel; called on startup and every 20 min |

**API routes:**

| Route | Returns |
|---|---|
| `GET /api/categories` | `[{ id, label }]` — all category metadata |
| `GET /api/home` | Top 4 items per category, used by the homepage |
| `GET /api/category/:id` | Full feed (up to 50 items) for one category |
| `GET /api/all` | All items from all categories merged — powers search |

**`public/index.html`**

The entire frontend lives in one file: CSS custom properties for light/dark theming, a small client-side router using the History API, and a handful of global functions (`cardClick`, `toggleComments`, `submitComment`) wired to inline event attributes.

---

## License

MIT — see [LICENSE](LICENSE) for details.

```
MIT License

Copyright (c) 2026 NorthPulse

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
