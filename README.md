# Visit Zimbabwe Tourism Platform

A responsive Next.js frontend for Zimbabwe's tourism offerings: destination and
tour catalogues, attraction maps, guides, an authenticated user area, and
email-based contact and booking inquiries.

![Visit Zimbabwe Preview](public/preview.png)

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 15 (Pages Router, SSG + ISR) |
| UI | React 19 |
| Styling | Tailwind CSS 3.4 |
| Components | Headless UI 2, Heroicons 2, Preline |
| Animation | Framer Motion |
| Maps | Mapbox GL + react-map-gl |
| Auth | JWT access/refresh tokens with cookie-backed session |
| Email | Nodemailer (contact + booking inquiry API routes) |
| Newsletter | Webhook-backed (`NEWSLETTER_WEBHOOK_URL`) |

## Requirements

- Node.js **22.12+** (see `.nvmrc`)
- npm (lockfile is committed; use `npm ci` in CI)

## Getting started

```bash
git clone https://github.com/phil23-4/tourism-frontend.git
cd tourism-frontend
npm ci
cp .env.example .env.local   # fill in the values you need
npm run dev
```

Open http://localhost:3000.

## Environment variables

All variables are documented in [`.env.example`](./.env.example). The important
ones:

```env
# API origin only — do NOT include /v1 (request paths already add it)
NEXT_PUBLIC_API_URL=https://api-tourism.onrender.com

# Absolute origin used for canonicals, Open Graph and the sitemap
NEXT_PUBLIC_SITE_URL=https://toursism-frontend.vercel.app

# Public Mapbox token (restrict it by URL in the Mapbox dashboard)
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=

# SMTP credentials for contact and booking inquiries (server-only)
SMTP_HOST=
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
CONTACT_EMAIL=

# HTTPS webhook that receives { email, source, subscribedAt, userAgent }
NEWSLETTER_WEBHOOK_URL=
```

`NEXT_PUBLIC_*` values are inlined into the build, so set them **before**
`npm run build` (on Vercel: Project → Settings → Environment Variables, then
redeploy). The API client trims a mistaken `/v1` or `/api/v1` suffix and warns
at build time, but the clean origin above is what should be configured.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (SSG + ISR) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint (`next lint`) |
| `npm test` | Unit tests (Node test runner, `test/unit/`) |
| `npm run test:smoke` | Boot the build and smoke-test routes, headers, sitemap and robots |
| `npm run content:snapshot` | Refresh `content/snapshot.json` from the API |
| `npm run audit:prod` | Fail on critical production dependency advisories |
| `npm run verify` | Lint → unit → build → smoke |

## Project structure

```
components/     UI components (common, home, attractions, tours)
pages/          Routes, API routes, sitemap.xml, robots.txt, 404/500
  api/          contact, booking-inquiry, newsletter, health
lib/            API client, auth, cookies, validation, geo, pricing, SEO, monitoring
content/        snapshot.json — last known-good catalogue used as a build fallback
hooks/          Reusable React hooks
styles/         Tailwind entrypoint
test/unit/      Node test-runner unit tests
scripts/        Smoke test and content snapshot generator
.github/        CI workflow
```

## Forms and inquiries

- **Contact** (`pages/api/contact.js`) — validated, length-bounded, HTML-escaped,
  rate-limited, honeypot-protected; sends via SMTP.
- **Booking inquiry** (`pages/api/booking-inquiry.js`) — the tour page's
  "Check availability" form. Sends an email inquiry with the tour, visitor count
  and preferred date. It does **not** create a booking or take payment.
- **Newsletter** (`pages/api/newsletter.js`) — validates the address and forwards
  it to `NEWSLETTER_WEBHOOK_URL`. Without that variable the endpoint returns
  `503` rather than pretending to succeed.

All three reject non-POST methods, enforce a per-IP rate limit and silently drop
honeypot submissions.

## Content snapshot and build resilience

`content/snapshot.json` holds the last known-good destinations, categories,
attractions and tours. `lib/data.js` reads the API first and falls back to the
snapshot on transport/5xx failures; a 404 still means "deleted". If both are
empty during a production build, the build **fails** instead of publishing an
empty catalogue. Refresh with `npm run content:snapshot` and commit the result.

`ALLOW_EMPTY_CONTENT=1` is the escape hatch for an intentional content freeze.

## SEO

- `components/common/Seo.js` sets title, description, canonical, Open Graph,
  Twitter cards and optional JSON-LD. Detail pages emit `TouristAttraction` /
  `Product` structured data.
- `pages/sitemap.xml.js` lists static routes plus every attraction and tour;
  `pages/robots.txt.js` advertises it and disallows private routes.
- The single-locale `i18n` config was removed, so there are no duplicate `/en/*`
  URLs.
- Unfinished sections (`/events`, `/investment`, `/news`, `/operators`,
  `/culture`, `/sustainability`, `/travel-tips`, `/zimbho`) render a de-indexed
  "coming soon" page and are not linked from the navigation or footer.

## Health and monitoring

- `GET /api/health` returns `200` with `{ status: 'ok' }` when the tourism API is
  reachable, `503` with `{ status: 'degraded' }` otherwise. Point uptime monitors
  at it.
- `lib/monitoring.js` captures render/API errors and Web Vitals. Set
  `NEXT_PUBLIC_ERROR_REPORT_URL` / `NEXT_PUBLIC_ANALYTICS_URL` to forward them,
  or leave empty to log only.

## CI and releases

`.github/workflows/ci.yml` runs on every PR and on `main`: install, lint, unit
tests, production build, smoke test, and the production dependency audit.
`main` is expected to be the deployed branch — see
[`PRODUCTION_READINESS.md`](./PRODUCTION_READINESS.md) for the remaining
hardening work (Sprint 3: `HttpOnly` sessions, nonce-based CSP, accessibility,
performance budgets).

## Contributing

1. Branch from `main`.
2. Keep changes scoped; include tests for logic in `lib/`.
3. Run `npm run verify` before opening a PR.

## License

No license file is currently included. Add one before distributing the code.
