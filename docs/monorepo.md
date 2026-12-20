# Workspace layout

The repository is an npm-workspaces monorepo with two independently deployed
Next.js apps and three small shared packages.

> Historical review notes (`PRODUCTION_READINESS.md`, `API_REVIEW.md`,
> `UX_UI_REVIEW.md`, `PHASE0_FIXES.md`, `PHASE1_FIXES.md`) predate the workspace
> split. Paths like `lib/`, `pages/` and `components/` in those files now live
> under `apps/web/`, and root-level commands need the matching
> `-w @visit-zimbabwe/web` workspace flag.

```
apps/
  web/        Public, traveller-facing site
  admin/      Visit Zimbabwe Admin
packages/
  config/     Shared Tailwind preset (design tokens)
  shared/     Client-safe API and money helpers
  ui/         Shared UI primitives (Brand)
workers/
  newsletter/ Separate Cloudflare Worker (own package.json and lockfile)
```

## Commands

Run these from the repository root:

- `npm ci` — install all workspace dependencies from the single root lockfile.
- `npm run dev:web` / `npm run dev:admin` — start one app (ports 3000 / 3001).
- `npm run build:web` / `npm run build:admin` — production build.
- `npm run lint` — lint both apps.
- `npm test` / `npm run test:admin` — unit tests.
- `npm run verify:web` / `npm run verify:admin` — the app's verify pipeline.

Use `npm run <script> -w @visit-zimbabwe/web` (or `@visit-zimbabwe/admin`) for
app-specific checks such as `test:smoke`, `test:a11y`, `test:bundle`,
`content:snapshot`, `check:env` and `audit:prod`.

## Boundaries

**Two deployables, two origins.** `apps/web` and `apps/admin` are separate Vercel
projects on different domains. They must not share cookies, sessions, CSP, or
deployment history. The admin keeps its own `admin_*` cookies and a smaller CSP
with no third-party scripts.

**Shared packages stay small and client-safe.**

- `packages/config` exports the Tailwind preset (`@visit-zimbabwe/config/tailwind-preset`)
  used by both apps' `tailwind.config.js`.
- `packages/shared` exports the normalized API client (`@visit-zimbabwe/shared/api`)
  and currency formatters (`@visit-zimbabwe/shared/money`). Everything in it must
  be safe to import from browser code or from server-side BFF routes.
- `packages/ui` exports shared primitives such as Brand
  (`@visit-zimbabwe/ui/Brand`, or `import { Brand } from '@visit-zimbabwe/ui'`).
  Both apps scan it in their Tailwind `content` paths.

Server-only code stays in each app's `lib/` (session helpers, cookie signing,
rate limiters, BFF guards). Sharing it would create a temptation to import it
from a client bundle, and the two apps need different cookie names and session
policies anyway. `apps/admin/lib/` intentionally has its own copies of the
small request/rate-limit helpers.

**Server-side authorization is per app and per route.** The public app's BFF
check enforces traveller ownership rules; the admin must enforce the `admin`
role in every admin BFF route and the tourism API must enforce it on the
endpoints themselves. The admin page guard calls `/v1/users/me` to confirm the
role and never trusts the browser-readable `admin_user` cookie.

**Workers stay separate.** `workers/newsletter` is a Cloudflare Worker with its
own dependencies and lockfile, outside the npm workspaces, and is typechecked in
its own CI job.

## Admin status

`apps/admin` currently contains the app shell, sign-in/sign-out session BFF,
server-verified page guard, shared admin BFF guard/client and UI primitives,
the booking operations, review moderation, people and content modules and the
payments, refunds, payouts, payout accounts and ledger modules, plus the
restore requests, deleted records and audit log modules and the smoke/unit
tests. The overview dashboard and account, notification, security and workspace
settings are wired as well, along with per-record audit timelines and the
global search command palette. Its visual system is documented in
[`admin-ui-design-guideline.md`](./admin-ui-design-guideline.md).
See
[`admin-client-feature-checklist.md`](./admin-client-feature-checklist.md) for
the checklist aligning both panels with newer API features.

## Adding shared code

1. Only add client-safe code to `packages/shared` or presentational primitives to
   `packages/ui`.
2. Give new entry points an explicit key in the package's `exports` map (for
   example `"./dates": "./dates.js"`).
3. Both apps list the package via `"*"` in their dependencies; the root install
   links the workspace automatically. No rebuild step is needed because the
   packages ship source and both apps set `transpilePackages`.
4. Keep Tailwind class literals inside `packages/ui` files that the apps scan —
   dynamically built class names are still not detected by Tailwind.

## Deployment and CI

Create two Vercel projects with Root Directories `apps/web` and `apps/admin`.
Each project needs its own environment variables and domain. See
[`../DEPLOYMENT.md`](../DEPLOYMENT.md).

CI has a job for each app plus the Worker typecheck. Shared-package changes are
exercised by both app jobs.
