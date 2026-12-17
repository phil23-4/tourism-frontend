# Visit Zimbabwe Admin

The admin app is a separate Next.js deployable with its own origin, session and
security headers. It shares brand tokens, the Brand component and the
client-safe API/money helpers with `apps/web`.

## Run locally

From the repository root:

```bash
npm ci
cp apps/admin/.env.example apps/admin/.env.local
npm run dev:admin   # http://localhost:3001
```

Use an account with the `admin` role. The public site runs separately with
`npm run dev:web`.

## Environment

- `NEXT_PUBLIC_API_URL` — API origin only (no `/v1`).
- `NEXT_PUBLIC_WEB_URL` — public site origin, used by the "View website" link.
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — optional durable rate
  limiting for admin sign-in (`KV_REST_API_URL` / `KV_REST_API_TOKEN` also work).

## Auth and security

- Sign-in goes through the same-origin `/api/session/login` BFF. It refuses
  non-admin accounts with `403` and revokes the refresh token it received.
- Session cookies are `admin_jwt` (15 min), `admin_refresh` (7 days) and a
  browser-readable `admin_user`; they are `HttpOnly` where appropriate,
  `SameSite=Strict`, host-only and prefixed so they never collide with the
  public site's `jwt`/`refresh`/`user`.
- The page guard re-checks `/v1/users/me` through the server session helper, so
  the readable `admin_user` cookie is only a rendering hint. The API must still
  enforce the admin role on every admin endpoint.
- Responses send a strict CSP (no third-party scripts), `X-Robots-Tag:
  noindex, nofollow`, and a disallow-all `robots.txt`.

## Routes

- `/signin` — admin sign-in.
- `/` — Overview shell (requires admin).
- `/bookings`, `/reviews`, `/settings` — placeholder modules; no operations are
  wired to the API yet.
- `/api/session` — current admin session; `/api/session/login`, `logout`,
  `refresh` — session BFF.

## Checks

```bash
npm run lint -w @visit-zimbabwe/admin
npm test -w @visit-zimbabwe/admin
npm run build -w @visit-zimbabwe/admin
npm run test:smoke -w @visit-zimbabwe/admin
```

`verify:admin` chains these (plus the production dependency audit is available
as `npm run audit:prod -w @visit-zimbabwe/admin`).

## Status

This is the admin scaffold: the shell, authentication, security posture and
smoke coverage are in place; booking, review, content and people modules still
need their admin API contracts and BFF routes. See
[`../../docs/monorepo.md`](../../docs/monorepo.md) and
[`../../docs/admin-ui-design-guideline.md`](../../docs/admin-ui-design-guideline.md).
