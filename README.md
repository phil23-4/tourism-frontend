# Visit Zimbabwe Tourism Platform

A Next.js workspace monorepo with two independently deployed apps:

- **`apps/web`** — the traveller-facing site: destination and tour catalogues,
  attraction maps, guides, an authenticated user area, online booking
  reservations, reviews, and email-based contact and inquiries.
- **`apps/admin`** — the Visit Zimbabwe Admin app: its own origin, session,
  security headers and operations workspace for bookings, review moderation,
  people, content, payments, refunds, payouts, the ledger, restore requests,
  deleted records, the audit log, the overview dashboard and account settings.

Shared design tokens, UI primitives and client-safe helpers live in
`packages/`. See [`docs/monorepo.md`](./docs/monorepo.md) for the boundaries.

![Visit Zimbabwe Preview](apps/web/public/preview.png)

## Tech stack

| Area | Choice |
| --- | --- |
| Repository | npm workspaces monorepo (`apps/*`, `packages/*`) |
| Framework | Next.js 15 (Pages Router, SSG + ISR) |
| UI | React 19 |
| Styling | Tailwind CSS 3.4 |
| Components | Headless UI 2, Heroicons 2, Preline |
| Animation | Framer Motion |
| Maps | Mapbox GL + react-map-gl (lazy-loaded) |
| Auth | HttpOnly session cookies via same-origin BFF routes; separate session per app |
| Email | Nodemailer (contact + booking inquiry API routes) |
| Newsletter | Webhook-backed (`NEWSLETTER_WEBHOOK_URL`) |

## Requirements

- Node.js **24+** (see `.nvmrc`)
- npm workspaces (one root lockfile; use `npm ci` in CI)

## Getting started

```bash
git clone https://github.com/phil23-4/tourism-frontend.git
cd tourism-frontend
npm ci

cp apps/web/.env.example apps/web/.env.local      # fill in the values you need
cp apps/admin/.env.example apps/admin/.env.local

npm run dev:web     # public site  -> http://localhost:3000
npm run dev:admin   # admin app    -> http://localhost:3001
```

Run either app on its own during development. The admin talks to the API
through its own BFF routes and signs in with an administrator account.

## Environment variables

Variables are documented per app in
[`apps/web/.env.example`](./apps/web/.env.example) and
[`apps/admin/.env.example`](./apps/admin/.env.example). The important public-site
ones:

```env
# API origin only — do NOT include /v1 (request paths already add it)
NEXT_PUBLIC_API_URL=https://api-tourism.onrender.com

# Absolute origin used for canonicals, Open Graph and the sitemap
NEXT_PUBLIC_SITE_URL=https://toursism-frontend.vercel.app

# Public Mapbox token (restrict it by URL in the Mapbox dashboard)
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=

# Channel Talk live chat: public plugin key + server-only member-hash secret
NEXT_PUBLIC_CHANNEL_PLUGIN_KEY=
CHANNEL_SECRET_KEY=

# SMTP credentials for contact and booking inquiries (server-only)
SMTP_HOST=
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
CONTACT_EMAIL=

# HTTPS webhook that receives { email, source, subscribedAt, userAgent }
NEWSLETTER_WEBHOOK_URL=
# Optional bearer token sent as Authorization: Bearer <token>
NEWSLETTER_WEBHOOK_TOKEN=
```

`NEXT_PUBLIC_*` values are inlined into the build, so set them **before**
`npm run build:web` or `npm run build:admin` (on Vercel: Project → Settings →
Environment Variables, then redeploy). The API client trims a mistaken `/v1` or
`/api/v1` suffix and warns at build time, but the clean origin above is what
should be configured.

The admin needs `NEXT_PUBLIC_API_URL` (and `NEXT_PUBLIC_WEB_URL` for its "View
website" link); it does not need SMTP, Mapbox, Channel Talk or newsletter
secrets.

## Scripts

| Root command | What it does |
| --- | --- |
| `npm run dev:web` / `dev:admin` | Development server for one app (ports 3000 / 3001) |
| `npm run build:web` / `build:admin` | Production build for one app |
| `npm run lint` | ESLint (`next lint`) for both apps |
| `npm test` / `npm run test:admin` | Unit tests for the web / admin app |
| `npm run verify:web` / `verify:admin` | Lint → unit → build → smoke (→ a11y, bundle for web) |
| `npm run typecheck:worker` | Typecheck the newsletter Cloudflare Worker |

App-specific checks live in each workspace, for example
`npm run test:smoke -w @visit-zimbabwe/web`, `npm run test:a11y -w @visit-zimbabwe/web`,
`npm run test:bundle -w @visit-zimbabwe/web`, `npm run content:snapshot -w @visit-zimbabwe/web`
and `npm run check:env -w @visit-zimbabwe/web -- --strict`. The web app also has
`audit:prod`; the admin has its own `audit:prod` and `test:smoke`.

## Project structure

```
apps/
  web/          Traveller-facing Next.js app
    pages/      Routes, API routes, session BFF, sitemap.xml, robots.txt, 404/500
      api/session/  login, register, logout, refresh, status (HttpOnly cookies)
      api/auth/     forgot/reset password, verify email, account restore (server-side)
      api/account/  profile data, photo upload, notifications, verification, deletion
      api/reviews/  review context, create/update/delete, "my reviews"
      api/bookings/ availability, reservations, cancellation, my bookings
      api/tours/    public tour availability
      api/          contact, booking-inquiry, newsletter, health, csp-report
    components/       UI components (common, home, attractions, tours)
    lib/              API client, session, auth, cookies, validation, geo, SEO, monitoring
    content/          snapshot.json — last known-good catalogue used as a build fallback
    hooks/            Reusable React hooks
    styles/           Tailwind entrypoint
    test/unit/        Node test-runner unit tests
    scripts/          Smoke, accessibility and bundle-budget checks; content snapshot
    public/           Images, fonts, icons, preview
  admin/        Admin app (its own origin and session)
    pages/        operations modules, sign-in, admin session and admin BFF routes
    components/   Admin shell, shared UI primitives and operations components
    lib/          admin session/guards and booking, review, people, content,
                  finance, recovery, overview, search and settings helpers
    test/unit/    Admin session, BFF and domain helper tests
    scripts/      Admin smoke test
    public/       robots.txt, fonts, icons
packages/
  config/       Shared Tailwind preset (design tokens)
  shared/       Client-safe API and money helpers
  ui/           Shared UI primitives (Brand)
workers/        Cloudflare Worker for newsletter signups (own package, typechecked in CI)
.github/        CI workflow
```

## Authentication

Each app handles auth through its own same-origin BFF routes and its own cookie
names; access and refresh tokens are never readable by browser JavaScript and
are never shared between the two origins.

### Public site (`apps/web`)

- `POST /api/session/login` calls the tourism API server-side and sets `jwt`
  (30 min) and `refresh` (30 days) as `HttpOnly; Secure; SameSite=Lax` cookies,
  plus a non-sensitive `user` cookie for rendering the navbar.
- `POST /api/session/register` is enumeration-safe like the API. The API answers
  `202` without tokens and emails the next step, so the BFF normally leaves the
  visitor signed out and the sign-up page asks them to check their inbox. The
  BFF still supports an older API that returns tokens and signs in immediately.
- `POST /api/session/logout` revokes the refresh token and clears all cookies.
- `POST /api/session/refresh` rotates both tokens.
- `GET /api/session` returns the current user for the UI.
- State-changing routes reject mismatched `Origin` requests and login, register,
  password-reset and email-lifecycle routes are rate-limited per IP.

`apps/web/hooks/useAuth.js` reads only the `user` cookie; no token ever reaches
client JS.

### Admin (`apps/admin`)

- `POST /api/session/login` verifies the credentials with the API and only sets
  cookies when the returned user has the `admin` role. A non-admin login is
  refused with `403` and its refresh token is revoked.
- Cookies are `admin_jwt` (15 min), `admin_refresh` (7 days) and a readable
  `admin_user` cookie used to render the shell. All three are `SameSite=Strict`
  and host-only on the admin domain.
- The admin page guard re-checks the signed-in user against `/v1/users/me` on
  each request; it never authorizes from the browser-readable `admin_user`
  cookie. The tourism API remains the authority on the admin role.
- The admin serves no third-party scripts, has its own tighter CSP and sends
  `X-Robots-Tag: noindex, nofollow` plus a disallow-all `robots.txt`.

### Account lifecycle

The API emails links to `/reset-password`, `/verify-email` and `/restore-account`;
all three pages now exist and submit through server-side BFF routes. The profile
page adds photo upload, emergency contacts, email-verification status/resend, and
account deactivation/deletion. Notification preferences live at
`/account/notifications` (the URL the API puts in notification emails).

Tokens and API secrets stay in the BFF. Multipart uploads are bounded and parsed
locally with Node's built-in `Response.formData()` before being forwarded. See
[`docs/phase-0-1-foundation.md`](./docs/phase-0-1-foundation.md) for the Phase 0
conventions and the remaining API-side prerequisites.

### Reviews

Traveller reviews are readable on attraction and tour detail pages. Signed-in
travellers can write, edit and delete their own reviews from those pages and
from `/account/reviews`. Review authoring and management follow the API's
ownership rules. Administrator moderation is intentionally not part of the
public app; it lives in the admin app (`apps/admin`) under `/reviews`, including
the reported-review queue and hide/restore/delete moderation actions.

The Phase 2 product rule is enforced in the same-origin BFF and reflected in the
UI:

- the traveller must have a **completed booking** for the tour, or for a tour
  linked to the attraction; and
- the activity must be over, calculated from the booking's departure date and
  the tour's duration.

The API still accepts a direct `POST /v1/reviews` without this check, so
server-side enforcement should also be added to the API for defence in depth.
See [`docs/phase-2-reviews.md`](./docs/phase-2-reviews.md).

### Bookings

Tours with published departures show live availability and a reservation form
on their detail page. A signed-in traveller chooses a departure and party size;
the BFF creates a pending booking with an `Idempotency-Key`, and the API holds
capacity for a limited period. `/account/bookings` lists the traveller's own
bookings, and `/account/bookings/[bookingId]` shows the hold countdown,
cancellation policy and cancel action.

No payment is collected online yet. Booking confirmation and other staff
operations live in the admin app (`apps/admin`) under `/bookings`, where
administrators can confirm, complete, mark no-show and cancel bookings; the
public app only lets travellers reserve, view and cancel their own bookings.
Payment collection and provider checkout follow in Phase 4. On completion, the
Phase 2 review flow becomes available once the activity end date has passed. See
[`docs/phase-3-bookings.md`](./docs/phase-3-bookings.md) for the implementation
and remaining API/operations prerequisites.

### Finance

Administrators manage the payment and payout lifecycle in `apps/admin` under
`/finance`: payment attempts and provider reconciliation, refunds and manual
refund completion, payout creation and settlement, Stripe Connect payout-account
onboarding, and the immutable charge/refund/payout/adjustment ledger with
per-currency totals. The public app still does not offer online provider
checkout; that belongs to the traveller-facing Phase 4 work.

### Recovery and audit

Administrators review restore requests in `apps/admin` under `/recovery`:
requests are approved or rejected by a second administrator (the requester
cannot decide their own request), with optional decision notes. Deleted records
are inspectable by resource type, can be restored through an admin request and
can be permanently purged only after the retention period and when no restore
request is pending. The audit log provides a searchable, immutable record of
content, account, finance and recovery activity with actor and resource links.

### Admin overview and settings

The admin overview dashboard shows live API totals for people, bookings,
payments, payouts, review moderation, recovery queues and notification
delivery, alongside the latest admin activity and links into the relevant
workspaces. Settings covers the signed-in administrator's account details and
profile, notification preferences, active-session management and password
reset, with workspace links and an explicit note where reporting defaults are
not exposed by the API yet. Record detail views show per-record audit
timelines, and the top bar exposes a Ctrl/Cmd+K command palette for
cross-workspace search.

## Forms and inquiries

- **Contact** — validated, length-bounded, HTML-escaped, rate-limited,
  honeypot-protected; sends via SMTP.
- **Booking inquiry** — the fallback "Check availability" form on tours without
  published departures. Sends an email inquiry with the tour, visitor count and
  preferred date. It does **not** create a booking or take payment.
- **Newsletter** — validates the address and forwards it to
  `NEWSLETTER_WEBHOOK_URL` (with `NEWSLETTER_WEBHOOK_TOKEN` as a bearer token
  when set); without the URL it returns `503`. The bundled
  [`workers/newsletter`](./workers/newsletter/README.md) Worker sends the
  welcome email through Cloudflare Email Service and requires the token.

All three reject non-POST and cross-origin requests, enforce a per-IP rate limit
and silently drop honeypot submissions.

## Trip planner

`/plan` builds a deterministic, day-by-day itinerary from the public catalogue —
there is no LLM or external planning service involved. `apps/web/lib/planner.js` scores
destinations, attractions and tours against the visitor's interests, pace and
optional budget, then assigns them to days (multi-day tours occupy consecutive
days). Every recommendation links to a real attraction or tour page, and the
chosen options are encoded in the URL so a plan can be shared or refreshed.

Visitors can save the current plan to browser storage (listed on
`/saved#plans`) or share it through the Web Share API with a clipboard
fallback. Saved plans store the planner form values rather than a frozen
itinerary, so reopening one runs the same deterministic engine again.

The engine is covered by `apps/web/test/unit/planner.test.mjs`, including a check
that plans generated from `apps/web/content/snapshot.json` contain no dead links.
`apps/web/test/unit/plans.test.mjs` covers saved-plan storage.

## Content snapshot and build resilience

`apps/web/content/snapshot.json` holds the last known-good destinations, categories,
attractions and tours. `apps/web/lib/data.js` reads the API first and falls back to the
snapshot on transport/5xx failures; a 404 still means "deleted". If both are
empty during a production build, the build **fails** instead of publishing an
empty catalogue. Refresh with `npm run content:snapshot -w @visit-zimbabwe/web`
and commit the result.

`ALLOW_EMPTY_CONTENT=1` is the escape hatch for an intentional content freeze.

## SEO

- `apps/web/components/common/Seo.js` sets title, description, canonical, Open Graph,
  Twitter cards and optional JSON-LD. Detail pages emit `TouristAttraction` /
  `Product` structured data.
- `apps/web/pages/sitemap.xml.js` lists static routes plus every attraction and tour;
  `apps/web/pages/robots.txt.js` advertises it and disallows private routes.
- Single-locale `i18n` was removed, so there are no duplicate `/en/*` URLs.
- Unfinished sections render a de-indexed "coming soon" page and are not linked
  from the navigation or footer.

## Security

- CSP (with a `/api/csp-report` violation sink), `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS,
  `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` and
  `X-Permitted-Cross-Domain-Policies`.
- `script-src` still needs `'unsafe-inline'` for Next's Pages Router bootstrap
  scripts; nonce-based enforcement requires the App Router (or a custom server).
  Inline event-handler attributes are blocked via `script-src-attr 'none'`.
- All public forms are validated, rate-limited and origin-checked; cards are
  never accepted by email.
- Rate limits are shared across serverless instances when `UPSTASH_REDIS_REST_URL`
  / `_TOKEN` (or Vercel KV) are set, with a per-instance in-memory fallback.
- The admin app uses a smaller CSP with no third-party script/style origins, its
  own `admin_*` cookies (`SameSite=Strict`, shorter lifetimes) and
  `noindex, nofollow`; it does not share cookies or sessions with the public
  origin.

## Accessibility

- Skip link, visible `:focus-visible` ring, labelled icon buttons, labelled form
  fields and live-region form status messages.
- Framer Motion honours `prefers-reduced-motion` via `MotionConfig`.
- `npm run test:a11y -w @visit-zimbabwe/web` checks every key page for missing `lang`/title/description,
  heading structure, image `alt`, unnamed links/buttons, `href="#"` and zoom
  blocking. It runs in CI. It is a fast guard, not a replacement for a full
  axe/manual audit.

## Performance

- Mapbox GL is split into `next/dynamic` (`ssr: false`) map sections, so it is not
  in the initial JS of the attraction/tour pages.
- `npm run test:bundle -w @visit-zimbabwe/web` computes the gzipped initial JS per page from the build
  manifest and fails above a 230 KB budget (largest page ≈ 210 KB).
- Images use `next/image` with allow-listed remote hosts; the API is cached via
  ISR (`revalidate` 1–5 min).

## Health and monitoring

- `GET /api/health` returns `200` with `{ status: 'ok' }` when the tourism API is
  reachable, `503` with `{ status: 'degraded' }` otherwise. Point uptime monitors
  at it.
- `apps/web/lib/monitoring.js` captures render/API errors and Web Vitals. Set
  `SENTRY_DSN` + `NEXT_PUBLIC_SENTRY_DSN` to send events to Sentry (with release
  and environment tags), or `NEXT_PUBLIC_ERROR_REPORT_URL` for a generic webhook.
  Without either, errors are logged to the console only.

## CI and releases

`.github/workflows/ci.yml` runs on every PR and on `main` with three jobs: the
web app (environment check, lint, unit tests, production build, smoke test,
accessibility check, initial-JS budget and dependency audit), the admin app
(lint, unit tests, build, smoke test and audit) and the newsletter Worker
typecheck. `main` is the deployed branch — see
[`PRODUCTION_READINESS.md`](./PRODUCTION_READINESS.md) for the remaining
follow-ups (Prettier rollout, TypeScript migration, Next 16/ESLint CLI, and a
browser-based axe/Lighthouse pass).

## Contributing

1. Branch from `main`.
2. Keep changes scoped; include tests for logic in the relevant app's `lib/`
   (or in the shared package when it is used by both apps).
3. Run `npm run verify:web` (and `npm run verify:admin` when you touch the admin
   or shared packages) before opening a PR.

## Deployment

The two apps are deployed as two separate Vercel projects from this repository
(root directories `apps/web` and `apps/admin`) on different domains. See
[`DEPLOYMENT.md`](./DEPLOYMENT.md) for the production environment checklist,
Sentry and Upstash setup, email deliverability, admin deployment, post-deploy
verification and rollback.

## License

No license file is currently included. Add one before distributing the code.
