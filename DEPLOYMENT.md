# Deployment checklist

Everything needed to run both deployables in production on Vercel. Work top to
bottom; each section has a way to verify it.

Deploy this repository as **two Vercel projects**. Each project must set its
Root Directory explicitly — do not build from the repository root:

| Vercel project | Root Directory | Example domain |
| --- | --- | --- |
| Visit Zimbabwe (public site) | `apps/web` | `visit-zimbabwe.com` |
| Visit Zimbabwe Admin | `apps/admin` | `admin.visit-zimbabwe.com` |

Each project has its own environment variables, domain and deployment history.
They must be on different origins so the admin session and cookies never overlap
with the public site's.

The code is deployable without these values, but the matching feature will be
degraded (for example, contact and booking return `503` without SMTP). Run the
validator at the end before announcing a launch.

## 1. Environment variables

Set these in the **web project's** Vercel → Settings → Environment Variables
for the **Production** environment (and Preview if you want working previews).

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | yes | `https://api-tourism.onrender.com` | API **origin only** — no `/v1` |
| `NEXT_PUBLIC_SITE_URL` | yes | `https://visit-zimbabwe.com` | Final domain; drives canonicals, sitemap and OG |
| `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` | yes | `pk.…` | Restrict it by URL in the Mapbox dashboard |
| `NEXT_PUBLIC_CHANNEL_PLUGIN_KEY` | yes | | Public Channel Talk plugin key for the live-chat widget |
| `CHANNEL_SECRET_KEY` | yes | | Server-only member-hash secret; never expose to the browser |
| `SMTP_HOST` | yes | `smtp.postmarkapp.com` | Transactional email provider |
| `SMTP_PORT` | yes | `465` | 465 = implicit TLS, 587 = STARTTLS |
| `SMTP_USER` | yes | | |
| `SMTP_PASS` | yes | | |
| `SMTP_FROM` | yes | `Visit Zimbabwe <no-reply@visit-zimbabwe.com>` | Must be a verified sender |
| `CONTACT_EMAIL` | yes | `info@zimbabwetourism.net` | Receives contact and booking inquiries |
| `NEWSLETTER_WEBHOOK_URL` | yes | `https://hooks.…` | HTTPS endpoint receiving `{ email, source, subscribedAt, userAgent }` |
| `NEWSLETTER_WEBHOOK_TOKEN` | recommended | random secret | Sent as `Authorization: Bearer …`; required by the bundled Cloudflare Worker |
| `SENTRY_DSN` | recommended | `https://key@o1.ingest.sentry.io/123` | Server-side error reporting |
| `NEXT_PUBLIC_SENTRY_DSN` | recommended | same DSN | Browser-side error reporting |
| `UPSTASH_REDIS_REST_URL` | recommended | `https://….upstash.io` | Durable rate limiting (or `KV_REST_API_URL`) |
| `UPSTASH_REDIS_REST_TOKEN` | recommended | | (or `KV_REST_API_TOKEN`) |
| `NEXT_PUBLIC_RELEASE` | auto | git SHA | Inlined from `VERCEL_GIT_COMMIT_SHA` if unset |
| `NEXT_PUBLIC_ENVIRONMENT` | auto | `production` | Derived from `VERCEL_ENV` if unset |
| `NEXT_PUBLIC_ERROR_REPORT_URL` | optional | | Generic webhook used only when no Sentry DSN is set |
| `NEXT_PUBLIC_ANALYTICS_URL` | optional | | Receives Web Vitals |

`NEXT_PUBLIC_*` values are baked into the build: after changing one you must
**redeploy**.

### Admin project

Set these in the **admin project's** Vercel → Settings → Environment Variables:

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | yes | `https://api-tourism.onrender.com` | API **origin only** — no `/v1` |
| `NEXT_PUBLIC_WEB_URL` | yes | `https://visit-zimbabwe.com` | Public site origin for the "View website" link |
| `UPSTASH_REDIS_REST_URL` | recommended | `https://….upstash.io` | Durable rate limiting for admin sign-in |
| `UPSTASH_REDIS_REST_TOKEN` | recommended | | |

The admin does not need SMTP, Mapbox, Channel Talk or newsletter secrets. Both
projects must be given `NEXT_PUBLIC_API_URL`; a value baked into one app's build
is not reused by the other.

## 2. Validate the environment

```bash
cd apps/web
vercel env pull .env.production.local --environment=production
node --env-file=.env.production.local scripts/check-env.mjs --strict
rm .env.production.local
```

`--strict` exits non-zero on anything that would leave a feature broken
(SMTP, Mapbox, newsletter, site URL). Use
`npm run check:env -w @visit-zimbabwe/web` for a read-only report; CI runs
`--ci`, which only requires the build-critical variables. The admin has no
validator; its production env needs only the required values above.

## 3. Sentry

1. Create a **Next.js** project in Sentry and copy its DSN.
2. Set both `SENTRY_DSN` (server) and `NEXT_PUBLIC_SENTRY_DSN` (browser) to that
   DSN. The DSN is public by design; do not use an auth token.
3. Redeploy. Events carry `release` (the Vercel git SHA) and `environment`
   (`production` / `preview`).
4. Verify in Sentry → Issues after a real error.

The integration uses Sentry's envelope protocol directly, so no SDK or source
maps are uploaded: client stack traces will show minified frames. Add
`@sentry/nextjs` later if you need de-minified traces, performance tracing or
session replay.

## 4. Durable rate limiting

Without a shared store, limits are per serverless instance. For real protection:

1. Create an **Upstash Redis** database (free tier is enough) or a **Vercel KV**
   store.
2. Copy the REST URL and token into `UPSTASH_REDIS_REST_URL` /
   `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` / `KV_REST_API_TOKEN`).
3. Redeploy. Limits are now shared, with a 1.5 s timeout and an automatic
   in-memory fallback if Redis is unreachable.

Current limits: public login/register and admin sign-in 10 per 10 min, contact 5
per 10 min, booking 5 per 10 min, newsletter 3 per 10 min, CSP reports 60 per
minute — all per IP. Configure the same Upstash database for the admin project
so its sign-in limit is shared across instances.

## 5. Email and deliverability

- Verify the sending domain with your SMTP provider and publish **SPF**, **DKIM**
  and (recommended) **DMARC** records.
- Send one contact and one booking inquiry from the deployed site; confirm they
  arrive (check spam too) and that **Reply-To** is the visitor's address.
- The API only mails `CONTACT_EMAIL`; no visitor-supplied recipients.

## 6. Newsletter

Point `NEWSLETTER_WEBHOOK_URL` at your list provider's HTTPS endpoint, or deploy
the [`workers/newsletter`](./workers/newsletter/README.md) Cloudflare Worker
that sends the welcome email through Cloudflare Email Service. Set the same
random value in `NEWSLETTER_WEBHOOK_TOKEN` (site) and
`NEWSLETTER_WEBHOOK_SECRET` (Worker secret), then subscribe with a real address.
Until the URL is set, the form shows a clear "temporarily unavailable" message
rather than pretending to succeed.

## 7. Maps

- Create a public Mapbox token and restrict it by URL to the production domain
  (and `http://localhost:3000` for development).
- Confirm a detail page renders the map after hydration.

## 8. Domain and SEO

1. Point the domain at Vercel and set `NEXT_PUBLIC_SITE_URL` to it (no trailing
   slash), then redeploy.
2. Check `https://<domain>/` canonical/OG tags, `https://<domain>/sitemap.xml`
   (56 URLs) and `https://<domain>/robots.txt`.
3. Point the admin domain at the **admin** project and set `NEXT_PUBLIC_WEB_URL`
   on that project to the public domain, then redeploy.
4. Confirm the admin is `noindex` (`X-Robots-Tag` and `robots.txt`), has its own
   CSP, and is not linked from the public sitemap.

## 9. Operations

- Enable **branch protection** on `main`: required PR + the web, admin and
  newsletter-worker CI checks.
- Create an **uptime monitor** on `GET /api/health` (expect 200; allow >30 s —
  the free Render API can cold-start for ~20 s). Alert on non-200.
- Upgrade the API from Render's free instance, or add a keepalive ping; cold
  starts are the main source of slow first visits.
- Configure Sentry alert rules (new issue, error spike) and a notification
  channel.
- Scope Vercel env vars per environment **and per project** so previews cannot
  hit production email or databases. Keep the admin's API URL and Upstash
  credentials separate from the public project's.
- Provision admin accounts through the tourism API with the `admin` role; the
  frontend never elevates an account.

## 10. Post-deploy verification

```bash
DOMAIN=https://visit-zimbabwe.com

curl -sI "$DOMAIN/" | grep -iE 'content-security-policy|strict-transport|cross-origin'
curl -s "$DOMAIN/api/health"                       # {"status":"ok",...}
curl -s "$DOMAIN/api/session"                      # {"authenticated":false,"user":null}
curl -s "$DOMAIN/sitemap.xml" | grep -c '<loc>'    # 56
curl -s -o /dev/null -w '%{http_code}\n' "$DOMAIN/does-not-exist"  # 404

ADMIN=https://admin.visit-zimbabwe.com

curl -sI "$ADMIN/signin" | grep -iE 'content-security-policy|x-robots-tag'  # CSP, noindex
curl -s "$ADMIN/robots.txt"                         # Disallow: /
curl -s -o /dev/null -w '%{http_code}\n' "$ADMIN/signin"  # 200
curl -s -o /dev/null -w '%{http_code}\n' "$ADMIN/"        # redirect to /signin
```

Manual pass: sign in on the public site and confirm `jwt`/`refresh` are
`HttpOnly` in DevTools; sign out; submit contact and booking forms; subscribe to
the newsletter; open an attraction and a tour detail page and check the map.
On the admin domain, sign in with an administrator account, confirm the
`admin_*` cookies are `HttpOnly` and `SameSite=Strict`, verify that a non-admin
account is refused, and sign out.

## 11. Rollback

Vercel keeps every deployment: **Deployments → … → Promote to Production** for an
instant rollback. The two projects roll back independently. Public content is
baked from `apps/web/content/snapshot.json` at build time, so rolling back the
web deployment also rolls back content.
