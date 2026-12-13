# Production Readiness Review — Visit Zimbabwe (tourism-frontend)

**Repo:** `phil23-4/tourism-frontend`
**Reviewed at:** working tree `73ef663` (branch `feat/guides-homepage-cleanup`), 2026-12-13
**Scope:** everything between "the build passes" and "we can run this as a public production service"
**Method:** static review of all 107 source files, `next build`, `next lint`, `npm audit`, a local
`next start` probe of routes/headers, and live probes of `https://toursism-frontend.vercel.app`
and `https://api-tourism.onrender.com`.

This document complements [`API_REVIEW.md`](./API_REVIEW.md). That document covers the
frontend↔API contract; this one covers release engineering, security, quality, content and
operations. API-contract items are cross-referenced, not repeated.

> **Sprints 1–3 are implemented, plus a production-ops follow-up.** See the implementation
> status sections at the end for what changed, the verification results, and what remains.

---

## Verdict

**Not production ready yet.** The application works — it builds, renders, talks to the API, and
the P0 API-integration fixes are live in production — but it is missing the safety net
(no tests, no CI), the security posture (EOL framework, JS-readable tokens, no security headers),
and the operational tooling (no monitoring, no release gate) that "production ready" implies.
It also still ships placeholder content and dead conversion forms.

Realistically **3–4 focused weeks** for one developer to close the blockers and high-priority
items, with the dependency upgrade and the test/CI foundation as the long poles.

### Scorecard

| Area | Status | Why |
| --- | --- | --- |
| API integration | 🟢 Good | P0 contract fixes are in the tree and in the deployed build; CORS now allows the Vercel origin (verified live) |
| Build | 🟡 Works, fragile | Build succeeds, but takes ~6 min, needs the live API, and silently emits empty pages if the API is down |
| Dependencies | 🔴 Blocker | `next@12.2.0` (EOL) with 1 critical + several high advisories; `nodemailer@6.10.0` high |
| App security | 🔴 Blocker | Auth tokens in JS-readable cookies without `Secure`; no CSP or security headers |
| Automated tests | 🔴 Blocker | Zero tests, zero coverage |
| CI/CD & release process | 🔴 Blocker | No CI; the deployed build is not on `main` |
| Observability | 🔴 Blocker | No error tracking, no uptime checks, `reportWebVitals` only `console.log`s |
| Content & legal | 🔴 Blocker | Terms page is lorem ipsum; privacy/cookie policies are empty; 4 "under construction" pages are linked from the main nav, plus 44 `href="#"` placeholder links |
| Core journeys | 🟡 Partial | Browse/detail/auth work; tour booking and both newsletter forms are non-functional |
| SEO | 🟡 Gaps | No sitemap, duplicate `/en/*` URLs, hard-coded preview domain, missing OG images |
| Accessibility | 🟡 Gaps | Page zoom disabled, unlabelled controls, no automated a11y check |
| Performance | 🟡 Acceptable | 76–155 kB first-load JS; Mapbox and a global `preline` import are the main costs; no budget or monitoring |

---

## 1. Release blockers (P0)

These should be false before the site is treated as production.

### P0-1. Framework is end-of-life and has a critical advisory

`next@12.2.0` (June 2022) and `react@17.0.2` are both out of support. `npm audit --omit=dev`
reports **34 vulnerabilities for production dependencies: 1 critical, 14 high, 19 moderate**,
concentrated in the framework and the Tailwind/PostCSS toolchain (note that the `@tailwindcss/*`
plugins are listed as runtime `dependencies`, which pulls build tooling into the production audit
and install):

- `next` — **critical**: image-optimizer RCE advisories (AVIF/SVG), cache poisoning, middleware
  SSRF/bypass, DoS. This app exposes the image optimizer publicly and serves user-facing images,
  so the RCE class is directly relevant.
- `nodemailer@6.10.0` — **high**: multiple SMTP command-injection / address-parser DoS advisories;
  `7.x` contains the fixes. This runs in `pages/api/contact.js`, reachable by anyone.
- `js-cookie` — **high**: prototype hijack in `assign()`, flagged "no fix available" on 3.0.5.
- `mapbox-gl` / `react-map-gl` / `pbf` — moderate, transitive.

**Needed:** plan and execute an upgrade to a currently supported Next.js (15.x; 14.2.x at minimum),
React 18/19, `nodemailer@7`, and a current `js-cookie` alternative if the advisory is still
unfixed. This is the single largest work item and it has migration surface:

- `images.domains` → `images.remotePatterns`
- `next/image` `layout`/`objectFit` props → `fill` + `style`
- `@tailwindcss/line-clamp` is built in since Tailwind 3.3; `next/font` replaces manual font work
- Headless UI 1.x → 2.x, Heroicons 1.x → 2.x, Framer Motion 6 → current (API/package rename)
- Re-verify Pages Router `i18n`, ISR, and the Mapbox `next/dynamic` imports
- Pin the runtime: add `.nvmrc` (Node 20 or 22 LTS) and `engines` (currently unpinned; local run used Node 24)

**Effort:** ~4–6 days including regression testing.

### P0-2. No test suite and no CI — nothing verifies a release

There is no test framework, no test files, no `.github/` directory, and `package.json` has only
`dev`/`build`/`start` (no `lint` script). The only quality gate is a successful build, and the
build cannot fail on logic regressions — the entire frontend↔API breakage documented in
`API_REVIEW.md` shipped past a green build.

**Needed, in order:**

1. CI workflow on every PR: install → `next lint` → unit tests → `next build` → smoke test.
2. Unit tests for the code most likely to break: `lib/api.js` (URL normalisation, retry,
   `ApiError` mapping), `lib/auth.js` (refresh rotation, `authenticatedRequest` 401 retry),
   price helpers (`priceDiscount` semantics), filter/sort/distance logic in `pages/attractions.js`.
3. Playwright smoke suite for the critical paths: home → `/attractions` → detail → `/tours` →
   detail → login → signup → contact submit → unknown slug returns 404.
4. A test that renders every route and asserts status 200/404, so broken pages/imports fail CI
   rather than production.

**Effort:** ~3–5 days for a credible baseline.

### P0-3. Auth tokens are readable by any injected script

`lib/auth.js:21-39` stores the access and refresh JWTs in cookies via `js-cookie` with
`sameSite: 'lax'` and no `Secure`, no `HttpOnly`. Because the app needs the token in JavaScript
to send `Authorization: Bearer`, it cannot be `HttpOnly` in the current architecture.

Consequences:

- Any XSS (a third-party script, a compromised dependency, an unescaped field) yields 30 days of
  refresh-token access — full account takeover, not just a 30-minute session.
- Without `Secure`, the cookie can be sent over plaintext HTTP if the browser ever hits an
  `http://` URL for the domain.
- There is no CSP to constrain injected scripts (`next.config.js` sets no headers).

**Needed (choose one):**

- **Preferred:** move token handling behind a same-origin BFF (Next API routes or middleware):
  the browser holds `HttpOnly; Secure; SameSite=Lax` cookies, Next attaches the bearer token
  server-side. This also fixes the "token in `__NEXT_DATA__`/JS" class entirely.
- **Minimum:** add `secure: process.env.NODE_ENV === 'production'`, a strict CSP with nonces or
  hashes, `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`, and
  `frame-ancestors 'none'`; document the residual risk.

**Effort:** 2–4 days for the BFF; ~1 day for the minimum.

### P0-4. No security headers

Verified against both the local server and production:

```
$ curl -sI http://127.0.0.1:3111/        # excerpt
HTTP/1.1 200 OK
ETag: "2d034-..."
Content-Type: text/html; charset=utf-8
Cache-Control: s-maxage=3600, stale-while-revalidate
Vary: Accept-Encoding
```

No `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`,
`Permissions-Policy`, or `X-Frame-Options`. Production gets HSTS from Vercel and nothing else
(Vercel also returns `access-control-allow-origin: *` on HTML, which is worth reviewing).

**Needed:** a `headers()` block in `next.config.js` (snippet in Appendix B), a CSP tuned for
Mapbox (`worker-src blob:`, `connect-src` to `api.mapbox.com` and the tourism API), Tailwind,
and Framer Motion, and a report-only rollout before enforcement.

**Effort:** ~1 day including CSP iteration.

### P0-5. The contact endpoint is an open, unvalidated mail relay

`pages/api/contact.js`:

- takes `{name, email, subject, message}` from `req.body` with **no validation, length limits,
  or sanitisation**;
- interpolates them raw into both the `text` and `html` bodies (HTML/markup injection into the
  email, and `\r\n` in `subject` is header-injection surface);
- has **no rate limiting, CAPTCHA, or honeypot**, so it can be used to send unlimited mail through
  the project's SMTP account (reputation and cost risk);
- hard-codes `secure: true`, which breaks any provider on port 587/STARTTLS;
- logs the raw error server-side and returns a generic 500 body to the client (good — keep the
  error detail out of the response).

**Needed:** schema validation (`zod`/manual), field length caps, HTML-escape or plain-text-only
body, strip CRLF from the subject, rate limit by IP (Upstash/KV or edge middleware), honeypot,
`secure: Number(process.env.SMTP_PORT) === 465`, request timeout, and a real reply-to set from the
validated `email`.

**Effort:** ~0.5–1 day.

### P0-6. Production ships placeholder and legally-void content

- `pages/terms.js:30` — the Terms of Service body is **lorem ipsum**. This is a legal blocker for
  a public site and it is linked from the footer.
- `pages/privacy.js`, `pages/cookies.js` — empty stubs (`{/* Add your content here */}`); no
  cookie policy despite the app setting auth cookies.
- `pages/events.js`, `pages/investment.js`, `pages/news.js`, `pages/operators.js`,
  `pages/zimbho.js` — render "Page under Construction". Four of the five (`/investment`,
  `/operators`, `/events`, `/news`) are top-level items in the primary navigation
  (`components/common/Navbar/nav.js:117,204,350,355`); `/zimbho` is reachable by direct URL.
- The primary nav contains **44 `href: '#'` placeholder links** (`nav.js`) — every dropdown
  sub-item that has not been built yet renders as a dead link. That is the most visible
  "unfinished" signal on the site.
- `pages/test.js` — a component playground, publicly reachable at `/test` (200 in production).
- Footer links to `/accommodation`, which does not exist (404).
- 14 referenced local assets do not exist (see Appendix A), including
  `/images/attractions-hero.jpg` and `/images/default.jpg`, plus the PWA icons
  (`/icon-192x192.png`, `/icon-512x512.png`) declared in `public/manifest.json`, and the
  `/images/og-image.jpg` + `/images/twitter-image.jpg` social cards.

**Needed:** real legal copy reviewed by counsel, real or removed policy pages, either finish or
de-index the construction pages, replace or remove the 44 `#` nav entries, delete `pages/test.js`,
fix or remove `/accommodation`, add the missing images (or remove the references), and decide the
cookie-consent posture if EU/UK visitors are in scope (auth cookies are strictly necessary, but
analytics would not be).

**Effort:** engineering ~1 day; content/legal is external and is usually the critical path.

### P0-7. Two core conversion flows are decorative

- Tour booking: `components/tours/TourDetails.js:305` renders a full "Schedule a Tour" form
  (name, guests, email, date) with a **"Check Tour Availability"** submit button in a bare
  `<form>` with no `action` and no `onSubmit`. It reloads the page and discards the input.
- Newsletter: `components/home/NewsletterSection.js:20` and
  `components/common/Footer/footer.js:124` both render subscribe forms with no handler.
- The header/footer search inputs (`components/common/Search.js`) point at `/assets/icon.svg`,
  which does not exist, and the component is unused.

For a tourism marketplace this is a lost-lead problem, not a cosmetic one.

**Needed:** wire the booking form to the API (or a CRM/form service) with validation, an
idempotency key, and a success/failure state; do the same for newsletter signup, or remove both
until the backend exists. Add server-side validation for each.

**Effort:** 1–3 days depending on whether backend endpoints exist.

### P0-8. The build depends on the live API and fails open

`lib/data.js` catches every error and returns `[]`; both list pages' `getStaticProps` catch and
return empty props. So if the API is cold, down, or misconfigured during a deploy, **the build
succeeds and ships a site with no attractions, no tours, and no destinations** — exactly the
failure mode described in `API_REVIEW.md`, but now silent by design.

The build is also slow and serial: `attractions/[slug]` took **156 s** and `tours/[slug]` **200 s**
(one API round-trip per page, cold starts included), ~6 minutes total. That scales linearly with
content: 500 tours would blow past hosting build limits.

**Needed:**

- Fail the build (or fall back to a committed content snapshot) when a *required* dataset is empty
  during `next build`, instead of shipping empty pages.
- Add a build-time assertion + alert: `totalResults > 0` for attractions/tours/destinations.
- Reduce SSG fan-out: keep `fallback: 'blocking'` and prebuild only the top N/hottest slugs, or
  move detail pages to on-demand ISR (`fallback: 'blocking'` with no `getStaticPaths` entries) so
  build time is independent of catalogue size. Add a concurrency-capped prefetch if bulk
  prebuilding is kept.
- Add `revalidate` on the list pages to match content churn (300 s is already set).

**Effort:** ~1–2 days.

### P0-9. No observability

There is no error tracking (Sentry/Rollbar), no analytics, no uptime monitoring, no structured
logging, and no health endpoint. `pages/_app.js:4-6` defines `reportWebVitals` that `console.log`s
metrics — noise, not telemetry — and `preline` is dynamically imported on every page load.

**Needed:** error tracking with release tagging and source maps, a `/api/health` route that
checks the API and returns 200/503, uptime checks on `/`, `/attractions`, `/tours`, real
`reportWebVitals` → analytics sink, and log the API base URL + response status on failures so a
misconfigured `NEXT_PUBLIC_API_URL` is visible immediately (the current client already normalises
the URL and warns at build time — forward that into telemetry).

**Effort:** ~1 day.

---

## 2. High priority (P1) — do before public launch or in the first hardening sprint

### Release process

- **`main` does not contain the deployed code.** `main` is 6 commits behind the working branch
  (`git log --oneline main..HEAD`), while the live site demonstrably serves the newer build
  (`__NEXT_DATA__` on `/attractions` contains populated `destinations` and all
  `initialAttractions`). So production is deploying from something other than `main`. Confirm the
  Vercel branch setting, merge the work to `main`, and protect `main` (required PR + required
  checks). Otherwise the next "deploy from main" — the normal thing a maintainer would do —
  silently regresses production to the pre-fix build.
- Add a PR template and a `CHANGELOG`/release notes habit; the commit history is good, keep it.
- Add `npm run lint`, `npm test`, `npm run typecheck` scripts so CI and humans share entry points.

### Configuration and docs

- **`.env.example` is missing** although `README.md` says `cp .env.example .env.local`. Add it with
  `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`, `SMTP_HOST`, `SMTP_PORT`,
  `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `CONTACT_EMAIL`.
- `.gitignore:32` ignores `public/*`. New images/videos silently cannot be committed — this will
  bite the moment someone adds a hero image. Replace with explicit ignores (`public/videos/*.mp4`
  or `/public/uploads`) and `git add -f` only if truly intended.
- `README.md` is stale: claims Next.js 13+, React Hook Form, Cloudinary, Prettier and a
  `LICENSE.md`, none of which exist; documented structure no longer matches. Fix it or delete it
  and point at this review.
- There is no `LICENSE` file despite the README's MIT claim.
- No `.nvmrc`/`engines` — pin Node.

### Secrets and third-party surface

- `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` is public by design, but it should be **URL-restricted in the
  Mapbox account** to the production domain (and localhost for dev) so a copied token cannot be
  billed against the project. Same for any future analytics/forms keys.
- Treat `SMTP_*`/`CONTACT_EMAIL` as server-only (they are, today) and rotate any credential that
  has ever been committed or pasted into a ticket.
- Vercel environment variables should be scoped per environment (production/preview/development);
  `NEXT_PUBLIC_API_URL` is baked in at build time, so a preview deploy can silently point at
  production.
- Add Dependabot or Renovate with grouped updates and a weekly schedule; with an EOL framework,
  manual upgrades are how the project got here.

### SEO

- No `sitemap.xml` (`/sitemap.xml` → 404 in production) and `robots.txt` has no `Sitemap:` line.
  Generate a dynamic sitemap that includes every attraction and tour slug (they come from ISR, so
  build it from the API at request time or on a schedule).
- **Duplicate URLs:** `next.config.js:4` enables `i18n` with a single locale `en`, which serves both
  `/` and `/en` (verified 200 for both, locally and in production) and both `/attractions` and
  `/en/attractions` — duplicate content with no `hreflang`. Either add real locales with
  `hreflang` + canonical, or remove `i18n` until there is a second locale.
- Hard-coded preview domain in metadata: `pages/index.js:71,83,90,102,115` use
  `https://toursism-frontend.vercel.app` for `canonical`, `og:url`, `og:image`, `twitter:image`.
  Drive the origin from `NEXT_PUBLIC_SITE_URL`; the OG/Twitter images themselves are 404.
- Canonicals/OG tags exist only on the homepage and detail pages; add a shared, overridable
  metadata component so every route gets title/description/canonical/OG.
- The 404 is Next's default. Ship a branded `pages/404.js` with links back to `/attractions` and
  `/tours`, and a `pages/500.js`.
- Consider JSON-LD (`TouristAttraction`, `Product`/`Offer` for tours, `BreadcrumbList`) — the data
  is already on the page and would meaningfully improve rich results for a tourism site.

### Accessibility

- `components/common/Layout/layout.js:25-26` sets
  `maximum-scale=1.0, user-scalable=no` and `pages/index.js` repeats a `maximum-scale=1` viewport.
  This blocks pinch-zoom — a WCAG 1.4.4 failure. Remove both.
- Layout emits `meta description` twice (`layout.js:16` and `:21`) with different text.
- Audit interactive controls: several icon-only buttons (carousel arrows, map controls, mobile
  filter toggles) need accessible names; verify focus trap and labelled titles on the Headless UI
  dialogs (`attractions.js`, `tours.js`), and that filter checkboxes/sort menus are keyboard
  operable.
- Add `eslint-plugin-jsx-a11y` and `@axe-core/playwright` (or `jest-axe`) to CI so regressions are
  caught automatically.

### Performance

- Establish a budget and measure: Lighthouse on `/`, `/attractions`, `/attractions/[slug]`,
  `/tours/[slug]` (mobile, throttled). Current first-load JS is 76–155 kB, which is fine; the
  risk is media.
- Mapbox GL is heavy and imported on detail pages; keep it out of the initial bundle via
  `next/dynamic` with `ssr: false` and a skeleton (verify the token is present — if
  `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` is unset the map silently fails).
- Audit `next/image` usage: 36 files use it, 9 raw `<img>` remain; confirm `sizes`, `priority` on
  the hero only, and that the hero video is poster-gated and not autoplayed on mobile data.
- `pages/_app.js` dynamically imports `preline` on every route. It is only needed for Preline's JS
  components; scope it to the pages that use them or drop it (the components in use are Headless UI).
- Add `@next/bundle-analyzer` as a dev dependency and a CI artifact, so bundle regressions are visible.

### Error handling and resilience

- No error boundaries anywhere. A thrown render error on a client component blanks the route; add
  a top-level boundary in `_app.js` and a per-detail boundary.
- Client fetches in `pages/attractions.js` / `pages/tours.js` should distinguish "empty result" from
  "request failed" in the UI (retry affordance), not just toast an error.
- Add a retry/backoff indicator for the Render cold-start (the API client already retries 5xx; the
  UI should show "waking up the server" rather than a red error).

---

## 3. Medium priority (P2) — backlog / hygiene

- **TypeScript (or at least JSDoc + `checkJs`).** The API host runs a generated `sdk/schema.d.ts`;
  using it would have caught every response-envelope and field-name bug in `API_REVIEW.md` at
  compile time. Migrating incrementally (`lib/` + `hooks/` first) is the highest-leverage
  long-term change.
- **Dead code and duplication:** three navbar implementations (`nav.js` is the one in use,
  `navbar.js` only in `meet-in-zim.js`, `navbars.js` unused); duplicate map trees
  (`common/Map` vs `attractions/Map`); unused `components/common/Search.js`,
  `components/common/FeaturedSpots.js`, `lib/loadAttractions.js`, `hooks/useScrollPosition.js`
  (unused). Consolidate or delete.
- **Unused/misplaced dependencies:** `swr` (0 imports), `sass` (no `.scss` files), `@types/mapbox-gl`
  should be a devDependency, `preline` only for its plugin + a global JS import. Removing them
  shrinks install time and the audit surface.
- **Formatting/lint:** README promises Prettier but there is no config and no `format` script. Add
  Prettier + `eslint-config-prettier` + `lint-staged`/Husky so CI and editors agree. `next lint`
  currently passes with one warning (`pages/attractions.js:252`, missing `router.query` dep).
- **Commit/branch hygiene:** `feat/guides-homepage-cleanup` carries unrelated cleanups; keep PRs
  scoped and squash-merge.
- **Caching/CDN:** confirm ISR cache headers per page type; HTML currently returns
  `max-age=0, must-revalidate` on the homepage. Verify the API's cache headers and consider
  `stale-while-revalidate` for list pages.
- **Cost/capacity:** the API is on a free Render instance that cold-starts (~30 s), which is why
  builds take minutes and first visits are slow. Budget for a paid instance or a ping/keepalive
  before launch.
- **i18n:** either commit to multiple locales (and re-add `hreflang`) or remove the single-locale
  config.
- **Analytics/privacy:** if you add analytics, add a consent mechanism and update the cookie policy;
  `localStorage` is currently unused (good).

---

## 4. What is already production-quality (keep it)

- The API contract work is genuinely good: central `lib/api.js` with origin normalisation,
  retry-on-cold-start, typed-ish `ApiError`; `lib/auth.js` with refresh rotation, a single-flight
  refresh promise, and 401 retry; `null` guards and `notFound` handling on detail pages.
- 404 semantics for unknown slugs, ISR with sensible `revalidate` values.
- The homepage and list pages are driven by API data, with correct pagination over the full
  catalogue (23 attractions / 18 tours).
- Consistent Tailwind design system, responsive layouts, and broad use of `next/image`.
- External links all carry `rel="noopener noreferrer"`.
- `poweredByHeader: false`, and no `dangerouslySetInnerHTML` / `eval` / `localStorage` anywhere.
- CORS on the API now allows the deployed frontend origin (verified live today).
- Clean commit history with meaningful messages.

---

## 5. Suggested execution plan

**Sprint 1 — unblock and de-risk (≈2 weeks)**
1. Merge the current branch to `main`, protect `main`, confirm the Vercel deployment branch (P1 release process).
2. Dependency upgrade spike: Next 15 + React 18/19 + nodemailer 7, fix build/lint breakage (P0-1).
3. Add CI: install, lint, build, Playwright smoke, `npm audit` gate (P0-2).
4. Security headers + `Secure` cookies (P0-3 minimum, P0-4).
5. Harden `/api/contact` (P0-5).
6. Error tracking + health endpoint + uptime checks (P0-9).

**Sprint 2 — launch content and flows (≈1–2 weeks, content-dependent)**
7. Legal pages, privacy/cookie policy, remove or finish construction pages, delete `/test`,
   fix `/accommodation`, add missing images and OG cards (P0-6).
8. Wire or remove the booking and newsletter forms (P0-7).
9. Fail-fast build + content snapshot; reduce SSG fan-out (P0-8).
10. Sitemap, canonical/OG component, remove or expand i18n, branded 404/500 (P1 SEO).

**Sprint 3 — hardening and polish (≈1–2 weeks)**
11. BFF/`HttpOnly` session migration (P0-3 preferred), CSP enforcement (P0-4).
12. Accessibility audit and fixes; axe in CI (P1).
13. Performance budget + Lighthouse CI; Mapbox/preline bundle work (P1).
14. Prettier/lint-staged, dependency cleanup, dead code removal (P2).
15. TypeScript migration plan (P2).

---

## 6. Release checklist (definition of production ready)

- [ ] `main` is the deployed branch and is protected; deploy verified from a tag/commit
- [ ] Supported Next.js/React; `npm audit --omit=dev` shows no critical/high
- [ ] CI green on every PR: lint, unit, build, smoke e2e
- [ ] Security headers present (CSP, nosniff, Referrer-Policy, Permissions-Policy, frame-ancestors)
- [ ] Session cookies `Secure` (+ `HttpOnly` via BFF) and rotation verified
- [ ] `/api/contact` validated, escaped, rate-limited, no header injection
- [ ] Build fails loudly if the API is unavailable; a deploy cannot ship empty lists
- [ ] Error tracking + uptime monitoring + `/api/health` live
- [ ] Terms/privacy/cookie policies are real; no lorem ipsum; no "under construction" links
- [ ] No public `/test`; no dead footer links; no `href="#"` entries in the primary nav; 0 missing image references
- [ ] Booking and newsletter forms either work or are removed
- [ ] Sitemap + robots + canonicals + OG images correct on the final domain
- [ ] No `maximum-scale`/`user-scalable=no`; keyboard/axe pass on key flows
- [ ] `.env.example` complete; Node version pinned; README accurate
- [ ] Lighthouse mobile ≥ 90 performance / 100 accessibility on `/`, `/attractions`, a detail page
- [ ] Cookie consent in place if analytics/advertising is added

---

## Appendix A — evidence

```
$ npx next build
✓ Compiled successfully
● /attractions             8.21 kB  155 kB
● /attractions/[slug] (ISR: 300 Seconds) (156444 ms)  ...
● /tours/[slug]       (ISR: 60 Seconds)  (200096 ms)  ...
+ First Load JS shared by all  76.2 kB

$ npx next lint
./pages/attractions.js
252:6  Warning: React Hook useEffect has a missing dependency: 'router.query'.  react-hooks/exhaustive-deps

$ npm audit --omit=dev
{"info":0,"low":0,"moderate":19,"high":14,"critical":1,"total":34}
next        critical (image optimizer RCE, cache poisoning, SSRF, DoS, ...)
nodemailer  high     (SMTP command injection, parser DoS, ...)
js-cookie   high     (prototype hijack in assign())  No fix available
mapbox-gl / react-map-gl / pbf  moderate

$ git log --oneline main..HEAD | wc -l
6                      # main does not contain the deployed fixes

# local next start probes
200 /            200 /attractions   200 /tours
200 /attractions/victoria-falls      200 /test
404 /nonexistent-page                404 /accommodation
200 /en  200 /en/attractions  200 /en/tours     # duplicate locale URLs

# production probes (2026-12-13)
200 https://toursism-frontend.vercel.app/attractions
    .vercel.app/attractions/victoria-falls
404 /does-not-exist  (Next default 404)
200 /test             404 /accommodation    404 /sitemap.xml
No CSP / nosniff / Referrer-Policy / Permissions-Policy (HSTS only, from Vercel)

# live API CORS (resolved relative to API_REVIEW.md)
$ curl -H "Origin: https://toursism-frontend.vercel.app" .../v1/destinations
HTTP/2 200
access-control-allow-origin: https://toursism-frontend.vercel.app

# missing local assets (14)
/images/attractions-hero.jpg        /images/default.jpg
/images/beitbridge-sez.jpg          /images/bulawayo-sez.jpg
/images/victoria-falls-sez.jpg      /images/investment-benefits.jpg
/images/natural-resources.jpg       /images/strategic-location.jpg
/images/tours/Bike-Tour-Victoria-Falls.jpg
/images/tours/Family-holidays-scaled.jpg
/images/tours/Kariba-Safari-Lodge.jpg
/images/tours/SkyLine.jpg
/images/tours/ZimbabweChikwenya32.jpg
/images/tours/mountain-climbing.jpg
# plus /icon-192x192.png, /icon-512x512.png (manifest), /apple-touch-icon.png,
#      /images/og-image.jpg, /images/twitter-image.jpg
```

Not measured in this pass (recommended next): Lighthouse scores, a full axe/assistive-technology
audit, load testing, and a manual booking/auth walkthrough on real devices.

---

## Appendix B — ready-to-use starting points

### Security headers (`next.config.js`)

```js
async headers() {
  const csp = [
    "default-src 'self'",
    "img-src 'self' data: blob: https://images.unsplash.com https://res.cloudinary.com https://ui-avatars.com https://*.mapbox.com",
    "script-src 'self' 'unsafe-inline' https://api.mapbox.com",
    "style-src 'self' 'unsafe-inline' https://api.mapbox.com",
    "connect-src 'self' https://api-tourism.onrender.com https://api.mapbox.com https://events.mapbox.com",
    "worker-src 'self' blob:",
    "font-src 'self' data:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  return [
    {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        { key: 'X-Frame-Options', value: 'DENY' },
      ],
    },
  ];
}
```

Roll CSP out as `Content-Security-Policy-Report-Only` first; `'unsafe-inline'` is needed until the
inline styles/scripts are hashed or nonced.

### CI skeleton (`.github/workflows/ci.yml`)

```yaml
name: ci
on: [pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm test -- --runInBand
      - run: npx playwright install --with-deps chromium
      - run: npm run build
        env:
          NEXT_PUBLIC_API_URL: ${{ secrets.NEXT_PUBLIC_API_URL }}
          NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN: ${{ secrets.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN }}
      - run: npx playwright test     # against `next start`, wired via webServer in the Playwright config
      - run: npm audit --omit=dev --audit-level=high
```

This assumes Jest for unit tests and that Playwright's `webServer` config starts `next start` on
the freshly built app; adjust if you choose Vitest instead. Keep the API pointed at a seeded
staging dataset, not production, once the fail-fast build guard is in place.

### Fail-fast build guard (`lib/data.js`)

```js
function assertNotSilentlyEmpty(name, rows) {
  if (process.env.NODE_ENV === 'production' && process.env.CI && rows.length === 0) {
    throw new Error(`[build] ${name} came back empty — refusing to publish an empty catalogue`);
  }
  return rows;
}
```

Apply to `loadAttraction`, `loadTours`, `loadDestinations`, then fall back to a committed
`content/snapshot.json` if you prefer availability over failing the build.

---

## Implementation status — Sprint 1

Applied on branch `chore/sprint-1-production-hardening` (merged to `main`), verified with
`npm run lint`, `npm test`, `npm run build`, `npm run test:smoke`, and `npm run audit:prod`.

### What changed

| Sprint 1 item | Result |
| --- | --- |
| Release process | `main` fast-forwarded to include the previously deployed work; the review and all Sprint 1 changes now live on `main`. Branch protection and the Vercel branch setting still need to be configured in GitHub/Vercel (manual). |
| Dependency upgrade | Next.js **15.5.29**, React/React DOM **19.1.10**, Headless UI **2.2.10**, Heroicons **2.2.0**, Framer Motion **15.0.2**, nodemailer **7.0.13**, Mapbox GL **3.37.0**, react-map-gl **8.1.3**, Tailwind **3.4.19**, PostCSS **8.5.35**. |
| Vulnerability removal | Dropped `js-cookie` (unfixed high advisory) in favour of `lib/cookies.js`; dropped unused `swr`, `sass`, `@tailwindcss/line-clamp`; moved build tooling to `devDependencies`. |
| Code migration | 43 Heroicons imports moved to `/24/...`; 14 renamed icons (`XIcon`→`XMarkIcon`, `LocationMarkerIcon`→`MapPinIcon`, `FilterIcon`→`FunnelIcon`, …); 27 `layout="fill"` → `fill`; 25 `objectFit` → `style={{ objectFit }}`; 2 `layout="responsive"` removed. Deleted the public `pages/test.js` playground route. |
| Security headers | `next.config.js` now sends CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and HSTS (production). CSP allow-lists the API, Mapbox, Cloudinary videos (`media-src`), Unsplash/Cloudinary/ui-avatars images, and blob workers. `images.domains` → `images.remotePatterns`. |
| Secure cookies | `lib/auth.js` sets `Secure` in production via the new cookie helper; session read/write/delete is explicit and unit tested. |
| Contact hardening | `pages/api/contact.js` validates and length-bounds every field, strips CRLF from header values, HTML-escapes the email body, adds a honeypot, rate-limits to 5 requests/IP/10 min, picks TLS by port (465 implicit / 587 STARTTLS), sets SMTP timeouts, and returns generic errors. Logic lives in `lib/validation.js` and `lib/rate-limit.js`. |
| Health endpoint | `GET /api/health` checks the tourism API (30 s default, `HEALTHCHECK_TIMEOUT_MS`) and returns `200 {status:"ok"}` or `503 {status:"degraded"}`, `Cache-Control: no-store`. |
| Error monitoring | `lib/monitoring.js` (console + optional `NEXT_PUBLIC_ERROR_REPORT_URL` / `NEXT_PUBLIC_ANALYTICS_URL` webhooks, no vendor SDK), an `ErrorBoundary` in `_app.js`, and `window.error` / `unhandledrejection` capture. Web Vitals are forwarded instead of `console.log`ged. |
| Tests | 8 files / **50 tests** with the built-in Node test runner (`test/unit/`): API client normalisation/error mapping/retry, contact validation and escaping, rate limiter, geo distance, pricing, cookies, health handler, contact handler, monitoring. Plus `scripts/smoke.mjs` (12 routes + header assertions). |
| CI | `.github/workflows/ci.yml`: Node 22, `npm ci`, lint, unit tests, build, smoke test, production audit gate. |
| Tooling/docs | `.env.example`, `.nvmrc` (22), `engines` (`>=22.12.0`), `lint`/`test`/`test:smoke`/`audit:prod`/`verify` scripts, `.npm-cache` ignored, README rewritten to match reality. |

### Verification results

```
npm run lint        -> 0 errors, 1 pre-existing warning (pages/attractions.js:239 exhaustive-deps)
npm test            -> 50 tests, 50 pass
npm run build       -> success, 96 pages; 23 attraction + 18 tour detail pages prerendered
npm run test:smoke  -> 12/12 routes OK; CSP/nosniff/referrer headers present
npm run audit:prod  -> exit 0 (gate = critical); 3 advisories remain: 2 high, 1 moderate
```

Runtime spot checks against `next start`: `/`, `/attractions` (23 items), `/tours`,
`/attractions/victoria-falls` (200), `/api/health` (200), `/test` and `/accommodation` (404).

### Remaining after Sprint 1

- **Manual infrastructure:** enable branch protection on `main` (required CI + PR), confirm the
  Vercel production branch, create the uptime monitor against `/api/health` (allow >30 s because
  of the Render cold start), and set `NEXT_PUBLIC_ERROR_REPORT_URL` to a real ingest endpoint.
- **Residual audit advisories:** nodemailer (address-parser/SMTP advisories, "no fix available"
  upstream) and the PostCSS copy bundled inside Next 15 ("no fix available"). Both are documented
  rather than ignored: the contact route only mails a fixed recipient with validated values, and
  PostCSS runs at build time. Revisit with Next 16 / a provider HTTP API if the advisories persist.
- **CSP still uses `'unsafe-inline'`** for scripts/styles; nonce-based enforcement is Sprint 3.
- **`next lint` is deprecated in Next 16** — migrate to the ESLint CLI in Sprint 2.
- **Build still fails open** if the API is unavailable (P0-8) — Sprint 2.
- Sprint 2/3 scope is otherwise unchanged: content/legal, dead conversion forms, sitemap/SEO,
  fail-fast builds, BFF `HttpOnly` sessions, accessibility, performance budget.

---

## Implementation status — Sprint 2

Applied on branch `chore/sprint-2-launch-readiness` (stacked on Sprint 1 so it can be reviewed
and merged after PR #5).

### What changed

| Sprint 2 item | Result |
| --- | --- |
| Legal content (P0-6) | `pages/terms.js`, `pages/privacy.js` and `pages/cookies.js` were rewritten as complete, plain-language policies (acceptance; what the service is and is not; accounts; acceptable use; IP; disclaimers; privacy data map, legal bases, sharing, retention, rights; a real cookie table for `jwt`, `refresh`, `user`). No lorem ipsum remains. |
| Unfinished pages (P0-6) | Eight unfinished routes (`/events`, `/investment`, `/news`, `/operators`, `/culture`, `/sustainability`, `/travel-tips`, `/zimbho`) now render a de-indexed "coming soon" page (`noindex, nofollow`) and are removed from the navigation and footer. The dead `/meet` prototype and `/accommodation` footer link were removed. |
| Navigation (P0-6) | The mega-menu data was rewritten around real routes (Explore / Investment / About). The 44 `href="#"` links and the placeholder copy behind them are gone, the section "more" links use each section's real destination, and the footer social icons now point at the real accounts. Dead `navbars.js`, `navbar.js` and `Tabs.js` components were deleted. |
| Conversion forms (P0-7) | The tour "Check availability" form submits to a new SMTP-backed `/api/booking-inquiry` route (validated, rate-limited, honeypot, generic errors) and confirms by email. The homepage and footer newsletter forms share a new `NewsletterForm` that submits to `/api/newsletter`, which forwards to `NEWSLETTER_WEBHOOK_URL` and returns a real error when it is not configured. Contact was refactored onto the shared `lib/email.js`. |
| Build resilience (P0-8) | `content/snapshot.json` now holds the last known-good catalogue (10 destinations, 13 categories, 23 attractions, 18 tours). Loaders fall back to it on transport/5xx failures (a 404 still means deleted), and a production build **throws** if both the API and snapshot are empty instead of publishing an empty site. Detail `getStaticPaths`/`getStaticProps` now use the same loaders. `npm run content:snapshot` refreshes it. |
| SEO (P1) | Removed the single-locale `i18n` config (no more duplicate `/en/*` URLs). Added `components/common/Seo.js` (title, description, canonical, Open Graph, Twitter, optional JSON-LD), used by `PageTemplate` and the main pages. Detail pages emit `TouristAttraction` / `Product` structured data. Added dynamic `sitemap.xml` and `robots.txt`, a branded `404` and a self-contained `500`. OG/Twitter images are real files now. |
| Assets (P0-6) | All 14 missing local image references were replaced with existing Cloudinary/local assets; PWA icons (192/512), `apple-touch-icon` and the OG/Twitter cards were generated from the existing logo. `.gitignore` no longer ignores `public/*`, so new assets can actually be committed. |
| Tests | 18 new unit tests (SEO builders, newsletter/booking validators and route handlers) bring the suite to **68 tests**. The smoke test now covers 16 routes and asserts sitemap/robots contents. |

### Verification

```
npm run lint        -> 0 errors, 1 pre-existing warning (pages/attractions.js:239)
npm test            -> 68 tests, 68 pass
npm run build       -> success, 69 pages; 23 attraction + 18 tour details prerendered
npm run test:smoke  -> 16/16 routes; sitemap/robots content present
npm run audit:prod  -> exit 0 at critical; 2 high + 1 moderate remain (upstream, documented)
```

Also confirmed during the build/run: the content snapshot is not shipped in client bundles,
`/robots.txt` and `/sitemap.xml` are dynamic and cached, and `/test`, `/accommodation` and the
removed `/meet` page return 404.

### Remaining after Sprint 2

- **Sprint 3 scope:** same-origin BFF with `HttpOnly` cookies, nonce-based CSP enforcement,
  accessibility audit + axe in CI, performance budget/Lighthouse CI, Next 16 and ESLint CLI
  migration.
- **Content:** the eight coming-soon routes still need real content (events, investment, news,
  operators, culture, sustainability, travel tips, Zimbho). They are intentionally unlinked and
  `noindex` until then.
- **Configuration:** newsletter signup needs `NEWSLETTER_WEBHOOK_URL`; booking/contact need the
  `SMTP_*` variables; `NEXT_PUBLIC_SITE_URL` should be set to the final custom domain so
  canonicals/sitemap/OG URLs are correct (it defaults to the current Vercel domain).
- **Manual infrastructure:** branch protection, Vercel branch settings and the uptime monitor
  from the Sprint 1 list are still external steps.

---

## Implementation status — Sprint 3

Applied on branch `chore/sprint-3-hardening` (stacked on Sprint 2).

### What changed

| Sprint 3 item | Result |
| --- | --- |
| BFF / `HttpOnly` sessions (P0-3) | Auth moved behind same-origin `/api/session` routes (`login`, `register`, `logout`, `refresh`, `status`). The access/refresh tokens are now `HttpOnly; Secure; SameSite=Lax` cookies set by the server; browser JS only sees the non-sensitive `user` cookie used by the navbar. State-changing session routes check `Origin`, and login/register are rate-limited per IP. `lib/auth.js` no longer stores or reads tokens; `hooks/useAuth.js` derives state from the `user` cookie. |
| CSP and header hardening (P0-4) | Added `script-src-attr 'none'` (blocks inline handler injection), `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `X-Permitted-Cross-Domain-Policies`, a `Report-To` group, and a `/api/csp-report` sink (rate-limited, truncates report fields). All public form routes now reject mismatched origins as well. |
| Accessibility (P1) | Added `pages/_document.js` (`lang="en"` — removing `i18n` had also removed Next's automatic lang), a skip link, a global `:focus-visible` ring, `MotionConfig reducedMotion="user"`, labels for the icon-only filter/layout/social controls, and description + `noindex` on the auth pages. The fake "Stockholm" weather widget was replaced with a real seasonal guide. |
| Automated a11y check (P1) | Added `lib/a11y.js` + `scripts/a11y-check.mjs` (`npm run test:a11y`): boots the build and checks 23 routes for missing `lang`/title/description, heading structure, image `alt`, unnamed links/buttons, `href="#"` and zoom blocking. Runs in CI. |
| Performance (P1) | Mapbox GL is no longer imported by the detail pages: the two map sections were extracted to `AttractionMapSection` / `TourMapSection` and loaded with `next/dynamic` (`ssr: false`). `npm run test:bundle` reads the build manifest and fails any page over 230 KB of gzipped initial JS. |
| Dead code (P2) | Removed 20 unreachable files/directories (the two unused map trees, duplicate navbar/tab/hero variants, unused cards, breadcrumbs, hooks, `lib/loadAttractions.js`, etc.). |
| Tests | 95 tests (20 session/cookie/origin tests and 7 a11y-auditor tests added). Smoke now covers 19 routes including `/api/session` and the 405 guards. |
| CI | The workflow now runs the accessibility check and the initial-JS budget after the build. |

### Verification

```
npm run lint        -> 0 errors, 1 pre-existing warning (pages/attractions.js:239)
npm test            -> 95 tests, 95 pass
npm run build       -> success, 69 pages; shared JS 116 kB
npm run test:smoke  -> 19/19 routes
npm run test:a11y   -> 23/23 routes
npm run test:bundle -> 34 pages within 230 kB (largest: /attractions, 209.7 kB)
```

Live probe against `next start`:

```
GET  /               -> <html lang="en">, CSP + COOP + CORP + Report-To present
GET  /api/session    -> {"authenticated":false,"user":null}
POST /api/session/login (bad credentials) -> 401 AUTHENTICATION_FAILED, no cookies
POST /api/session/login (evil Origin)     -> 403
```

Mapbox is now in separate async chunks and is absent from the detail pages' initial chunk lists.

### Remaining after Sprint 3

- **CSP nonces:** `script-src` still needs `'unsafe-inline'` because the Pages Router
  cannot nonce Next's inline bootstrap scripts. Enforcing a nonce requires the App
  Router (or a custom server); the CSP report sink is in place to support that
  migration.
- **Prettier / lint-staged:** deliberately deferred. A repo-wide format would add a
  several-thousand-line whitespace diff that buries the hardening review; it should
  be a standalone, mechanical PR.
- **TypeScript:** migration plan is to add `tsconfig.json` with `allowJs`, convert
  `lib/` and `hooks/` first, then wire the API's generated `sdk/schema.d.ts` for
  typed responses, and finally convert components page by page.
- **Next 16 / ESLint CLI:** `next lint` is deprecated in Next 16; migrate to
  `eslint .` with the flat config when upgrading (the packages are already on
  Next 15.5).
- **Browser-level audits:** a full axe run and Lighthouse/real-device performance
  pass still need a browser runner (Playwright); the current a11y and bundle
  checks are fast, dependency-free guards.
- **Authenticated E2E:** the session routes are unit-tested and probed with a real
  401/403, but a full sign-in → refresh → sign-out flow needs a test account and
  SMTP credentials in the environment.
- **Manual infrastructure (unchanged):** branch protection, Vercel branch
  settings, the uptime monitor, and the production env vars from Sprints 1–2.

---

## Implementation status — production ops follow-up

Closed the engineering gaps between "launch-ready" and "operations-ready".

| Item | Result |
| --- | --- |
| Durable rate limiting | `lib/rate-limit.js` now uses **Upstash Redis / Vercel KV** over their REST API when `UPSTASH_REDIS_REST_URL` + `_TOKEN` (or `KV_REST_API_URL` + `_TOKEN`) are set. A single atomic Lua `EVAL` increments and expires the window; calls have a 1.5 s timeout, a 30 s cooldown after a failure, and fall back to the in-process window (with a one-time warning) so the site never fails closed. All route call sites now await the limiter. |
| Sentry | `lib/sentry.js` implements DSN parsing, Sentry event/envelope construction and envelope ingestion via `fetch` — no SDK or install. `lib/monitoring.js` reports to Sentry when a DSN is configured (else the generic webhook), with stack frames, tags and `extra`. `next.config.js` inlines `NEXT_PUBLIC_RELEASE` (Vercel git SHA) and `NEXT_PUBLIC_ENVIRONMENT` (`VERCEL_ENV`) so events are tagged per deployment. Source maps are not uploaded (documented); add `@sentry/nextjs` later for de-minified traces/tracing. |
| Environment validation | `lib/env-check.js` + `scripts/check-env.mjs` validate API/site URLs (including the `/v1` mistake), Mapbox token shape, SMTP host/port/credentials/from/contact email, newsletter webhook, Sentry DSN, and Redis pairs. Modes: report (default), `--ci` (build-critical only, wired into CI), and `--strict` (everything needed for launch). |
| Deployment checklist | [`DEPLOYMENT.md`](./DEPLOYMENT.md) documents the Vercel variables, Sentry and Upstash setup, SPF/DKIM/DMARC and email verification, newsletter and Mapbox configuration, domain/SEO, branch protection, uptime monitoring, post-deploy `curl` checks and rollback. |

### Verification

```
npm run lint        -> 0 errors, 1 pre-existing warning
npm test            -> 117 tests, 117 pass (9 env-check, 9 Sentry, 4 Redis tests added)
npm run build       -> success, 69 pages
npm run test:smoke  -> 19/19 routes
npm run test:a11y   -> 23/23 routes
npm run test:bundle -> 34 pages within 230 kB
```

### What remains (external, not code)

- Fill the production values from `DEPLOYMENT.md` and run
  `node --env-file=.env.production.local scripts/check-env.mjs --strict`.
- Create the Sentry project and set both DSN variables; add alert rules.
- Create the Upstash/Vercel KV store for shared rate limits (optional but
  recommended; without it limits are per instance).
- Verify SMTP deliverability (SPF/DKIM/DMARC) with a real contact and booking
  inquiry, and a real newsletter subscription.
- Legal review of the policies; a browser-based axe/Lighthouse/real-device pass.
- Branch protection, uptime monitor on `/api/health`, and a paid API tier or
  keepalive.
