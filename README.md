# Website Analytics Dashboard

A self-hosted, privacy-first website analytics platform built in the style of Plausible and Fathom Analytics. No cookies, no tracking pixels, no third-party scripts — just clean, fast analytics you fully own and control.

![Dashboard Preview](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![Backend](https://img.shields.io/badge/Express-TypeScript-blue?style=flat-square&logo=express)
![Database](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql)

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [How It Was Built](#how-it-was-built)
- [Local Development](#local-development)
- [Running E2E Tests](#running-e2e-tests)
- [GeoIP Setup](#geoip-setup-optional)
- [API Reference](#api-reference)
- [Deployment](#deployment)
- [Security Notes](#security-notes)

---

## Features

| Feature | Description |
|---|---|
| Real-time live feed | Server-Sent Events stream of last 5 minutes of activity |
| UTM campaign charts | Grouped bar chart comparing sources across mediums |
| Funnel analysis | Multi-step conversion tracking via parameterised PostgreSQL CTEs |
| GeoIP lookup | Country, region, city via MaxMind GeoLite2 (optional) |
| Privacy-safe sessions | Daily-rotating SHA-256 hash — no cookies, no raw IPs stored |
| SPA-aware tracker | Patches `history.pushState` / `popstate` for accurate navigation tracking |
| Device breakdown | Browser, OS, device type via ua-parser-js |
| Period comparison | Visitor change % vs previous equal period |
| JWT auth | Bearer token and `?token=` query param for SSE compatibility |
| Rate limiting | 60 req/min collection, 200 req/min API |
| Playwright E2E tests | 5 tests covering tracker behaviour on SPA navigation |
| Docker Compose | One-command local database setup |

---

## Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express 4.19
- **Language**: TypeScript 5
- **Database**: PostgreSQL 16 via `pg` (node-postgres)
- **Auth**: JSON Web Tokens (`jsonwebtoken`)
- **GeoIP**: MaxMind GeoLite2 (`maxmind` npm package)
- **User-Agent parsing**: `ua-parser-js`
- **Security**: `helmet`, `cors`, `express-rate-limit`, `compression`

### Dashboard
- **Framework**: Next.js 14 (App Router)
- **UI**: React 18
- **Charts**: Chart.js 4, react-chartjs-2
- **Styling**: Tailwind CSS 3
- **Language**: TypeScript 5

### Infrastructure
- **Database**: PostgreSQL 16-alpine (Docker)
- **Cache**: Redis 7-alpine (Docker)
- **Tests**: Playwright

---

## Project Structure

```
website-analytics-dashboard/
│
├── docker-compose.yml              # PostgreSQL + Redis containers
├── .env.example                    # Environment variable template
│
├── tracker/
│   └── tracker.js                  # ~2 KB browser tracker (IIFE, no dependencies)
│
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                # App entry — mounts routes, runs migrations
│       │
│       ├── routes/
│       │   ├── collect.ts          # POST /api/collect — event ingestion pipeline
│       │   ├── stats.ts            # All analytics endpoints + SSE live feed
│       │   ├── sites.ts            # CRUD for tracked sites
│       │   └── auth.ts             # POST /api/auth/token — JWT generation
│       │
│       ├── db/
│       │   ├── client.ts           # pg.Pool wrapper + runMigrations()
│       │   └── migrations/
│       │       ├── 001_create_sites.sql
│       │       ├── 002_create_events.sql
│       │       └── 003_create_sessions.sql
│       │
│       ├── middleware/
│       │   ├── auth.ts             # JWT verify — Bearer header or ?token= param
│       │   ├── geoip.ts            # MaxMind reader init + graceful null fallback
│       │   └── rateLimit.ts        # collectLimiter + apiLimiter
│       │
│       └── lib/
│           ├── fingerprint.ts      # generateSessionId() — SHA-256 daily hash
│           ├── parse.ts            # parseUserAgent() — ua-parser-js wrapper
│           └── referrer.ts         # parseReferrer() — maps hostnames to sources
│
├── dashboard/
│   ├── package.json
│   ├── next.config.mjs             # Rewrites /api/* → backend (eliminates CORS)
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   │
│   ├── app/
│   │   ├── layout.tsx              # Root layout with header
│   │   ├── page.tsx                # Site selector grid
│   │   └── [siteId]/
│   │       └── page.tsx            # Full analytics dashboard (client component)
│   │
│   ├── components/
│   │   ├── MetricCard.tsx          # Stat tile with change indicator
│   │   ├── LineChart.tsx           # Visitors + pageviews over time
│   │   ├── BarChart.tsx            # Horizontal bar (reusable)
│   │   ├── TopPages.tsx            # Pages table with progress bars
│   │   ├── TopSources.tsx          # Traffic sources with proportional bars
│   │   ├── DeviceBreakdown.tsx     # Doughnut chart — desktop/mobile/tablet/bot
│   │   ├── RealTimeCounter.tsx     # "X online today" with green ping dot
│   │   ├── LiveFeed.tsx            # SSE EventSource — scrolling event stream
│   │   └── UTMComparisonChart.tsx  # Grouped horizontal bar per utm_medium
│   │
│   └── lib/
│       ├── api.ts                  # Typed API client + resolveBase() for SSR
│       └── formatters.ts           # formatNumber, formatDuration, formatPercent
│
└── e2e/
    ├── playwright.config.ts        # Chromium, webServer on :4444
    ├── fixture-server.js           # Express test server + tracker stub
    └── tracker.spec.ts             # 5 Playwright tests
```

---

## How It Was Built

### Privacy Architecture

The core privacy guarantee: **no visitor can be identified or tracked across sessions, days, or sites.**

Every incoming event generates a session ID using:

```
SHA-256( ip + ":" + userAgent + ":" + siteId + ":" + YYYY-MM-DD )
.slice(0, 32)
```

- The **date salt** prevents cross-day linking — the same browser is a fresh visitor every day
- The **siteId** in the hash prevents cross-site linking of the same visitor
- The **raw IP is never written** to the database — it is only used to compute the hash

### Database Schema

Three tables, set up by migrations that run automatically on startup:

**`sites`** — tracks registered websites
```sql
id          UUID PRIMARY KEY DEFAULT gen_random_uuid()
domain      TEXT UNIQUE NOT NULL
name        TEXT NOT NULL
api_key     TEXT UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex')
created_at  TIMESTAMPTZ DEFAULT NOW()
```

**`events`** — every pageview and interaction
```sql
id              BIGSERIAL PRIMARY KEY
site_id         UUID REFERENCES sites(id)
session_id      TEXT                    -- 32-char SHA-256 slice, never raw IP
event_type      TEXT                    -- 'pageview' | 'pageleave'
pathname        TEXT
referrer        TEXT
referrer_source TEXT                    -- normalised: 'Google', 'Twitter', etc.
utm_source      TEXT
utm_medium      TEXT
utm_campaign    TEXT
utm_content     TEXT
utm_term        TEXT
country         TEXT                    -- from GeoIP, nullable
region          TEXT
city            TEXT
browser         TEXT                    -- from ua-parser-js
browser_version TEXT
os              TEXT
device_type     TEXT                    -- desktop | mobile | tablet | bot
screen_width    INTEGER
duration        INTEGER                 -- milliseconds, set on pageleave
created_at      TIMESTAMPTZ DEFAULT NOW()
```

**`sessions`** — aggregated per-visit stats
```sql
id          TEXT
site_id     UUID
entry_page  TEXT
exit_page   TEXT
page_count  INTEGER DEFAULT 1
is_bounce   BOOLEAN DEFAULT TRUE
first_seen  TIMESTAMPTZ
last_seen   TIMESTAMPTZ
PRIMARY KEY (id, site_id)
```

### Tracker Design (`tracker/tracker.js`)

A self-contained IIFE (~2 KB). No build step required. Core behaviour:

1. Reads `data-site-id` and `data-endpoint` from its own `<script>` tag at runtime
2. Extracts UTM params from the current URL using `URLSearchParams`
3. `send(event, extra)` — uses `navigator.sendBeacon` for fire-and-forget, falls back to `fetch({ keepalive: true })`
4. `trackPageview()` — guards against same-path double-fires by comparing `location.pathname` to `lastPath`
5. Patches `history.pushState` and `history.replaceState` — wraps each to call `trackPageview()` after the original
6. Listens to `window.popstate` for browser back/forward navigation
7. Listens to `window.pagehide` (not `beforeunload`) for the `pageleave` event — `pagehide` fires reliably on iOS Safari and allows `sendBeacon` to complete

### Backend Pipeline (per event)

When `POST /api/collect` receives a hit:

1. Validate body — `siteId`, `event`, `url` required → 400 if missing
2. Look up site by `siteId` → 404 if not found
3. Extract client IP from `X-Forwarded-For` header (never stored)
4. Call `generateSessionId(ip, userAgent, siteId, today)` → 32-char hex
5. Call `parseUserAgent(ua)` → `{ browser, browserVersion, os, deviceType }`
6. Call `lookupGeo(ip)` → `{ country, region, city }` (nulls if GeoIP disabled)
7. Call `parseReferrer(referrer, domain)` → normalised source name
8. `INSERT INTO events (...)` — 20-column parameterised query
9. `INSERT INTO sessions ... ON CONFLICT DO UPDATE` — upserts session stats
10. Return `204 No Content` immediately (step 1 returns 202, rest runs async)

### Funnel Analysis

The funnel endpoint builds a dynamic chain of PostgreSQL CTEs without any string interpolation. Every step path is passed as a `$N` parameter:

```sql
WITH step0 AS (
  SELECT DISTINCT session_id FROM events
  WHERE site_id=$1 AND pathname=$2 AND event_type='pageview'
),
step1 AS (
  SELECT DISTINCT e.session_id FROM events e
  JOIN step0 s ON e.session_id = s.session_id
  WHERE e.site_id=$1 AND e.pathname=$3 AND e.event_type='pageview'
    AND e.created_at > (
      SELECT MIN(created_at) FROM events
      WHERE session_id=e.session_id AND site_id=$1 AND pathname=$2
    )
)
SELECT
  (SELECT COUNT(*) FROM step0) AS s0,
  (SELECT COUNT(*) FROM step1) AS s1
```

This is SQL injection safe by construction — user-supplied step paths are always bound parameters.

### SSE Live Feed

The `/api/stats/:siteId/live` endpoint:

1. Sets `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`
2. Calls `res.flushHeaders()` immediately to open the stream
3. Polls the database every 5 seconds for the last 5 minutes of events
4. Sends a keepalive comment (`": keepalive\n\n"`) every 30 seconds to prevent proxies closing the connection
5. Clears both intervals on `req.on('close')` to prevent leaks

Because `EventSource` (the browser API) cannot send custom headers, JWT auth is accepted as a `?token=` query parameter for this endpoint only.

### Next.js Proxy Pattern

`next.config.mjs` rewrites every `/api/*` request to the backend:

```js
async rewrites() {
  return [{ source: '/api/:path*', destination: `${BACKEND_URL}/api/:path*` }]
}
```

This means:
- The browser only ever talks to `localhost:3000` (or your production domain)
- No CORS headers needed anywhere
- The backend URL is never exposed to the client
- The `EventSource` for SSE also uses the proxied URL, so the `?token=` pattern works seamlessly

---

## Local Development

### Prerequisites

- **Node.js** 18 or newer
- **npm** 9 or newer
- **PostgreSQL** 16+ (or Docker Desktop)

---

### Step 1 — Clone the repository

```bash
git clone https://github.com/fozankhana/website-analytics-dashboard.git
cd website-analytics-dashboard
```

---

### Step 2 — Set up the database

**Option A — Docker (easiest)**

```bash
docker-compose up -d
```

PostgreSQL starts on port `5432` with:
- User: `analytics`
- Password: `secret`
- Database: `analytics`

**Option B — Existing PostgreSQL**

Connect as a superuser and run:

```sql
CREATE USER analytics WITH PASSWORD 'secret';
CREATE DATABASE analytics OWNER analytics;
GRANT ALL PRIVILEGES ON DATABASE analytics TO analytics;
```

---

### Step 3 — Configure the backend

```bash
cp .env.example backend/.env
```

Open `backend/.env` and set:

```env
DATABASE_URL=postgresql://analytics:secret@localhost:5432/analytics
JWT_SECRET=your-random-secret-at-least-32-characters-long
PORT=3001
DASHBOARD_ORIGIN=http://localhost:3000

# Optional — leave blank if you don't have a MaxMind .mmdb file
MAXMIND_DB_PATH=./GeoLite2-City.mmdb
```

---

### Step 4 — Start the backend

```bash
cd backend
npm install
npm run dev
```

Expected output:

```
[INFO] ts-node-dev ver. 2.0.0
[geoip] MAXMIND_DB_PATH not set — geo lookup disabled
[db] migration applied: 001_create_sites.sql
[db] migration applied: 002_create_events.sql
[db] migration applied: 003_create_sessions.sql
[server] listening on :3001
```

Migrations run automatically — no separate step needed.

---

### Step 5 — Generate a JWT token

```bash
curl -s -X POST http://localhost:3001/api/auth/token \
  -H "Content-Type: application/json" \
  -d '{"userId":"dev"}'
```

Response:
```json
{ "token": "eyJhbGci..." }
```

Copy the token value.

---

### Step 6 — Create your first tracked site

```bash
curl -s -X POST http://localhost:3001/api/sites \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -d '{"domain":"yourdomain.com","name":"My Site"}'
```

Response:
```json
{
  "id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "domain": "yourdomain.com",
  "name": "My Site",
  "api_key": "...",
  "created_at": "..."
}
```

Note the `id` — this is your `siteId`.

---

### Step 7 — Start the dashboard

```bash
# from the project root
cat > dashboard/.env.local << EOF
BACKEND_URL=http://localhost:3001
NEXT_PUBLIC_DEMO_TOKEN=<YOUR_TOKEN>
EOF

cd dashboard
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll see the site you just created.

---

### Step 8 — Add the tracker to a page

Paste inside the `<head>` of any HTML page:

```html
<script
  data-site-id="<YOUR_SITE_ID>"
  data-endpoint="http://localhost:3001/api/collect"
  src="http://localhost:3001/tracker.js"
  async
></script>
```

Every page navigation will now send a `pageview` event to your backend.

---

## Running E2E Tests

The test suite uses Playwright with route interception — no real backend required.

```bash
cd e2e
npm install
npx playwright install chromium
npx playwright test
```

What the 5 tests verify:

| Test | What it checks |
|---|---|
| Initial pageview | `pageview` event fires on first page load |
| pushState navigation | Second `pageview` fires after `history.pushState`, URL is `/about` |
| pageleave duration | `pageleave` event fires with `duration > 0` on navigation away |
| No double-fire | Same-path `pushState` does NOT send a second pageview |
| Payload structure | Event body has correct `siteId` and numeric `screenWidth` |

---

## GeoIP Setup (optional)

Without a GeoIP database the platform works fully — country/region/city fields are `NULL`.

To enable geo data:

1. Register free at [maxmind.com/en/geolite2/signup](https://www.maxmind.com/en/geolite2/signup)
2. Download **GeoLite2-City.mmdb**
3. Place it in the `backend/` directory
4. Set `MAXMIND_DB_PATH=./GeoLite2-City.mmdb` in `backend/.env`
5. Restart the backend

---

## API Reference

### Authentication

All `/api/stats/*` and `/api/sites` endpoints require a JWT in the `Authorization` header:

```
Authorization: Bearer <token>
```

The `/api/stats/:siteId/live` SSE endpoint also accepts `?token=<token>` because `EventSource` cannot send headers.

---

### Auth endpoints

| Method | Path | Body | Description |
|---|---|---|---|
| `POST` | `/api/auth/token` | `{ userId, secret? }` | Generate a JWT. Set `ADMIN_SECRET` env var to require `secret` field. |

---

### Site endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/sites` | List all sites |
| `POST` | `/api/sites` | Create a site `{ domain, name }` |
| `GET` | `/api/sites/:id` | Get one site |
| `DELETE` | `/api/sites/:id` | Delete a site |

---

### Collection endpoint

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/collect` | None | Ingest a tracker event |

Body:
```json
{
  "siteId": "uuid",
  "event": "pageview",
  "url": "https://yourdomain.com/page",
  "referrer": "https://google.com",
  "screenWidth": 1920,
  "utm_source": "newsletter",
  "utm_medium": "email",
  "utm_campaign": "launch"
}
```

---

### Stats endpoints

All accept `?period=` query param. Options: `today`, `7d` (default), `30d`, `90d`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/stats/:siteId/summary` | Visitors, pageviews, bounce rate, avg duration, visitor % change vs previous period |
| `GET` | `/api/stats/:siteId/timeseries` | Daily visitor + pageview counts (hourly for `today`) |
| `GET` | `/api/stats/:siteId/pages` | Top 20 pages by pageviews |
| `GET` | `/api/stats/:siteId/sources` | Top traffic sources by unique visitors |
| `GET` | `/api/stats/:siteId/devices` | Device / browser / OS breakdown |
| `GET` | `/api/stats/:siteId/countries` | Top 50 countries |
| `GET` | `/api/stats/:siteId/utm` | UTM source + medium grouped by visitors and pageviews |
| `GET` | `/api/stats/:siteId/funnel?steps=/,/pricing,/checkout` | Multi-step funnel — returns count and drop-off % per step |
| `GET` | `/api/stats/:siteId/live` | **SSE stream** — emits last 5 min of events every 5 seconds |

---

### Utility

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Returns `{ status: "ok", ts: "..." }` |
| `GET` | `/tracker.js` | Serves the browser tracker script (24-hour cache) |

---

## Deployment

### Deploy the Backend

#### Railway / Render / Fly.io

1. **Build the TypeScript:**
   ```bash
   cd backend
   npm install
   npm run build
   ```

2. **Set environment variables** in your host's dashboard:
   ```
   DATABASE_URL=postgresql://user:pass@host:5432/analytics
   JWT_SECRET=<strong-random-secret>
   PORT=3001
   DASHBOARD_ORIGIN=https://your-dashboard-domain.com
   ADMIN_SECRET=<optional-production-guard>
   ```

3. **Start command:**
   ```bash
   node dist/index.js
   ```

   Migrations run automatically — no separate command needed.

#### VPS / Ubuntu with PM2

```bash
# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
npm install -g pm2

# Clone and build
git clone https://github.com/fozankhana/website-analytics-dashboard.git
cd website-analytics-dashboard/backend
npm install && npm run build

# Create .env
nano .env   # paste your environment variables

# Start
pm2 start dist/index.js --name analytics-backend
pm2 save
pm2 startup
```

---

### Deploy the Dashboard

#### Vercel (recommended — zero config)

1. Fork or push to your GitHub account
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import the repo
3. Set **Root Directory** to `dashboard`
4. Add environment variables:
   ```
   BACKEND_URL=https://your-backend-domain.com
   NEXT_PUBLIC_DEMO_TOKEN=<your-jwt-token>
   ```
5. Click **Deploy**

Vercel auto-detects Next.js. The `/api/*` rewrite in `next.config.mjs` proxies all API calls through Vercel to your backend — no CORS configuration needed.

#### Self-hosted with Nginx

```bash
cd dashboard
npm install
npm run build

# Start with PM2
npm install -g pm2
pm2 start npm --name analytics-dashboard -- start
pm2 save
```

Nginx config:

```nginx
server {
    listen 80;
    server_name analytics.yourdomain.com;

    location / {
        proxy_pass         http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable HTTPS with Certbot:
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d analytics.yourdomain.com
```

---

### Add the Tracker to Your Production Site

Replace `localhost:3001` with your deployed backend URL:

```html
<head>
  <!-- Website Analytics -->
  <script
    data-site-id="<YOUR_SITE_ID>"
    data-endpoint="https://your-backend-domain.com/api/collect"
    src="https://your-backend-domain.com/tracker.js"
    async
  ></script>
</head>
```

The script is ~2 KB, loads async, has a 24-hour browser cache, and does not block page rendering.

---

### Full Docker Compose (all services)

Extend `docker-compose.yml` for a complete containerised stack:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: analytics
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: analytics
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - analytics-net

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://analytics:secret@postgres:5432/analytics
      JWT_SECRET: changeme-use-a-real-secret
      PORT: 3001
      DASHBOARD_ORIGIN: http://localhost:3000
    ports:
      - "3001:3001"
    depends_on:
      - postgres
    networks:
      - analytics-net

  dashboard:
    build: ./dashboard
    environment:
      BACKEND_URL: http://backend:3001
    ports:
      - "3000:3000"
    depends_on:
      - backend
    networks:
      - analytics-net

volumes:
  pgdata:

networks:
  analytics-net:
```

```bash
docker-compose up -d --build
```

---

## Security Notes

- **`.env` and `.env.local` are gitignored** — never commit secrets
- Use a **strong `JWT_SECRET`** (32+ random characters) in production — use `openssl rand -base64 32` to generate one
- Set **`ADMIN_SECRET`** in production to prevent anyone from generating tokens via the API
- All `/api/stats/*` and `/api/sites` routes require a valid JWT — only `/api/collect` and `/tracker.js` are unauthenticated
- Raw IP addresses are **never stored** — only used transiently to compute the session hash
- The tracker sets **no cookies and uses no localStorage**
- Rate limiting protects both the collection endpoint (60/min) and the API (200/min) against abuse

---

## Contributing

Pull requests are welcome. For major changes please open an issue first to discuss what you would like to change.

---

*Built with Express, TypeScript, Next.js 14, PostgreSQL, Chart.js, and Playwright.*
