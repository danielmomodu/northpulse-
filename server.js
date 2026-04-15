const express = require('express');
const Parser = require('rss-parser');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; NewsBoard/1.0; +https://newsboard.local)',
    'Accept': 'application/rss+xml, application/xml, text/xml, */*'
  },
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
      ['enclosure', 'enclosure'],
      ['description', 'description'],
      ['summary', 'summary'],
    ]
  }
});

// Each category may have a single `url` or multiple `urls`.
const CATEGORIES = [
  { id: 'global',        label: 'Global',         url:  'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { id: 'canada',        label: 'Canada',         url:  'https://www.cbc.ca/cmlink/rss-topstories' },
  { id: 'ontario',       label: 'Ontario',        url:  'https://www.cbc.ca/cmlink/rss-canada-toronto' },
  { id: 'toronto',       label: 'Toronto',        url:  'https://www.thestar.com/search/?f=rss&t=article&c=news*&l=50&s=start_time&sd=desc' },
  { id: 'durham',        label: 'Durham/Local',   url:  'https://www.durhamradionews.com/feed' },
  { id: 'business',      label: 'Business',       url:  'https://financialpost.com/feed/' },
  { id: 'investment',    label: 'Investment',     url:  'https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EGSPC&region=US&lang=en-US' },
  { id: 'travel',        label: 'Travel',         url:  'https://www.theguardian.com/travel/rss' },
  { id: 'tech',          label: 'Tech',           url:  'https://techcrunch.com/feed/' },
  { id: 'social',        label: 'Social',         url:  'https://feeds.feedburner.com/BuzzFeed' },
  { id: 'nigeria',       label: 'Nigeria',        urls: [
    'https://www.vanguardngr.com/feed/',
    'https://dailypost.ng/feed/',
    'https://www.premiumtimesng.com/feed',
  ]},
  { id: 'sports',        label: 'Sports',         urls: [
    'https://www.bbc.co.uk/sport/football/rss.xml',
    'https://feeds.skysports.com/skysports/football/news',
    'https://www.espn.com/espn/rss/soccer/news',
    'https://www.espn.com/espn/rss/news',
    'https://api.foxsports.com/v1/rss?partnerKey=zBaFxRyqKx9jnrlv',
  ]},
  { id: 'entertainment', label: 'Entertainment',  urls: [
    'https://variety.com/feed/',
    'https://www.rollingstone.com/music/music-news/feed/',
    'https://deadline.com/feed/',
    'https://www.hollywoodreporter.com/feed/',
    'https://pitchfork.com/rss/news',
  ]},
  { id: 'politics',      label: 'Politics',       urls: [
    'https://feeds.bbci.co.uk/news/politics/rss.xml',
    'https://rss.politico.com/politics-news.xml',
    'https://www.thestar.com/politics.rss',
    'https://globalnews.ca/politics/feed/',
    'https://thehill.com/rss/syndicator/19109',
  ]},
];

const cache = {};
const CACHE_TTL = 20 * 60 * 1000; // 20 minutes

// IDs whose feeds have malformed XML — fetch raw and sanitise before parsing
const LENIENT_IDS = new Set([]);

async function fetchRawFeed(url) {
  const res = await fetch(url, {
    timeout: 10000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; NewsBoard/1.0)',
      'Accept': 'application/rss+xml, application/xml, text/xml, */*',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  let xml = await res.text();
  // Fix bare (valueless) XML attributes like <img loading> → <img loading="">
  xml = xml.replace(/<[^>]+>/g, tag =>
    tag.replace(/\s([\w:-]+)(?=[\s/>])/g, (m, name) => ` ${name}=""`)
  );
  return xml;
}

function stripHtml(html) {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function excerpt(text, maxLen = 160) {
  const clean = stripHtml(text);
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
}

// Parse a single URL into a raw feed object
async function parseSingleUrl(url, categoryId) {
  if (LENIENT_IDS.has(categoryId)) {
    const xml = await fetchRawFeed(url);
    return parser.parseString(xml);
  }
  return parser.parseURL(url);
}

// Normalise a raw feed item into our schema
function normaliseItem(item, feed, category) {
  const link = item.link || item.guid || '#';
  let faviconDomain = '';
  try { faviconDomain = new URL(link).hostname; } catch {}
  return {
    title: item.title || 'Untitled',
    link,
    pubDate: item.pubDate || item.isoDate || null,
    source: feed.title || category.label,
    faviconDomain,
    excerpt: excerpt(item.contentSnippet || item.content || item.description || item.summary || ''),
    category: category.id,
    categoryLabel: category.label,
  };
}

async function fetchFeed(category) {
  const now = Date.now();
  const cached = cache[category.id];
  if (cached && now - cached.fetchedAt < CACHE_TTL) {
    return cached.items;
  }

  const urls = category.urls || [category.url];

  try {
    const feedResults = await Promise.allSettled(
      urls.map(url => {
        console.log(`Fetching ${category.label} from ${url}`);
        return parseSingleUrl(url, category.id);
      })
    );

    const seen = new Set();
    const items = [];

    for (const result of feedResults) {
      if (result.status !== 'fulfilled') {
        console.error(`  Sub-feed failed for ${category.label}: ${result.reason.message}`);
        continue;
      }
      const feed = result.value;
      for (const raw of (feed.items || []).slice(0, 50)) {
        const link = raw.link || raw.guid || '#';
        if (seen.has(link)) continue;
        seen.add(link);
        items.push(normaliseItem(raw, feed, category));
      }
    }

    // Sort newest first
    items.sort((a, b) => {
      const ta = a.pubDate ? new Date(a.pubDate).getTime() : 0;
      const tb = b.pubDate ? new Date(b.pubDate).getTime() : 0;
      return tb - ta;
    });

    const final = items.slice(0, 50);
    cache[category.id] = { fetchedAt: now, items: final };
    console.log(`  -> Cached ${final.length} items for ${category.label}`);
    return final;
  } catch (err) {
    console.error(`Failed to fetch ${category.label}: ${err.message}`);
    if (cached) return cached.items;
    return [];
  }
}

async function fetchAllFeeds() {
  await Promise.allSettled(CATEGORIES.map(cat => fetchFeed(cat)));
}

// Prime cache on startup, then refresh every 20 minutes
fetchAllFeeds();
setInterval(fetchAllFeeds, CACHE_TTL);

app.use(express.static(path.join(__dirname, 'public')));

// API: all categories metadata
app.get('/api/categories', (req, res) => {
  res.json(CATEGORIES.map(c => ({ id: c.id, label: c.label })));
});

// API: homepage — top 4 from each category
app.get('/api/home', async (req, res) => {
  const results = await Promise.allSettled(CATEGORIES.map(cat => fetchFeed(cat)));
  const sections = CATEGORIES.map((cat, i) => {
    const items = results[i].status === 'fulfilled' ? results[i].value : [];
    return { id: cat.id, label: cat.label, items: items.slice(0, 4) };
  }).filter(s => s.items.length > 0);
  res.json(sections);
});

// API: single category feed
app.get('/api/category/:id', async (req, res) => {
  const cat = CATEGORIES.find(c => c.id === req.params.id);
  if (!cat) return res.status(404).json({ error: 'Category not found' });
  const items = await fetchFeed(cat);
  res.json({ id: cat.id, label: cat.label, items });
});

// API: all stories from all categories — used by client-side search
app.get('/api/all', async (req, res) => {
  const results = await Promise.allSettled(CATEGORIES.map(cat => fetchFeed(cat)));
  const items = [];
  CATEGORIES.forEach((cat, i) => {
    if (results[i].status === 'fulfilled') items.push(...results[i].value);
  });
  items.sort((a, b) => {
    const ta = a.pubDate ? new Date(a.pubDate).getTime() : 0;
    const tb = b.pubDate ? new Date(b.pubDate).getTime() : 0;
    return tb - ta;
  });
  res.json(items);
});

// Catch-all: serve index.html for client-side routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\nNorthPulse running at http://localhost:${PORT}\n`);
});
