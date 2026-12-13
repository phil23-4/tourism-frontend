# Visit Zimbabwe Tourism Platform

A responsive Next.js frontend for Zimbabwe's tourism offerings: destination and
tour catalogues, attraction maps, guides, and an authenticated user area.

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
| Email | Nodemailer (contact form API route) |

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

# Public Mapbox token (restrict it by URL in the Mapbox dashboard)
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=

# SMTP credentials for the contact form (server-only)
SMTP_HOST=
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
CONTACT_EMAIL=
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
| `npm run test:smoke` | Boot the build and smoke-test routes + headers |
| `npm run audit:prod` | Fail on high/critical production dependency advisories |
| `npm run verify` | Lint → unit → build → smoke |

## Project structure

```
components/     UI components (common, home, attractions, tours)
pages/          Routes, including pages/api/contact.js and pages/api/health.js
  api/          Serverless API routes
lib/            API client, auth, cookies, validation, geo, pricing, monitoring
hooks/          Reusable React hooks
styles/         Tailwind entrypoint
test/unit/      Node test-runner unit tests
scripts/        Smoke test
.github/        CI workflow
```

## API integration

All calls go through `lib/api.js`, which normalises the API origin, retries
cold-start gateway errors, and maps the API's `{ code, errorCode, message }`
error shape onto `ApiError`. The API contract (endpoints, envelopes, known
quirks) is documented in [`API_REVIEW.md`](./API_REVIEW.md).

## Authentication

- Login/registration store an access token (30 min) and a refresh token
  (30 days) in cookies; `Secure` is set in production.
- `lib/auth.js` rotates the refresh token on a 401 and retries once.
- `hooks/useAuth.js` exposes the session to the navbar.

## Health and monitoring

- `GET /api/health` returns `200` with `{ status: 'ok' }` when the tourism API
  is reachable, `503` with `{ status: 'degraded' }` otherwise. Point uptime
  monitors at it.
- `lib/monitoring.js` captures render/API errors and Web Vitals. Set
  `NEXT_PUBLIC_ERROR_REPORT_URL` / `NEXT_PUBLIC_ANALYTICS_URL` to forward them,
  or leave empty to log only.

## CI and releases

`.github/workflows/ci.yml` runs on every PR and on `main`: install, lint, unit
tests, production build, smoke test, and the production dependency audit.
`main` is expected to be the deployed branch — see
[`PRODUCTION_READINESS.md`](./PRODUCTION_READINESS.md) for the remaining
hardening work.

## Contributing

1. Branch from `main`.
2. Keep changes scoped; include tests for logic in `lib/`.
3. Run `npm run verify` before opening a PR.

## License

No license file is currently included. Add one before distributing the code.
