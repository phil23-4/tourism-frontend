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

## Shared BFF and UI foundation

Every `/api/admin/*` route uses the same guard and response helpers in
`lib/admin-bff.js`:

```js
import {
  callAdminApi,
  requireAdminApi,
  sendAdminError,
} from '../../../lib/admin-bff.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });
  if (!context) return;

  try {
    const data = await callAdminApi(
      context.session,
      '/v1/bookings?status=pending&limit=25'
    );
    return res.status(200).json({ ok: true, ...data });
  } catch (error) {
    return sendAdminError(res, error);
  }
}
```

`requireAdminApi` sets `Cache-Control: no-store`, enforces the route's allowed
methods, checks same-origin for state-changing requests, and verifies the
token-backed session against `/v1/users/me` before returning the admin actor.
It never authorizes from the browser-readable `admin_user` cookie.
`sendAdminError` maps API statuses to safe operator messages and clears the
session on `401`.

- `lib/admin-client.js` — browser request wrapper for `/api/admin/*` (JSON and
  `FormData`) with typed `AdminClientError` status, `errorCode` and field errors.
- `lib/multipart.js` — bounded multipart reader for upload BFF routes
  (`maxBytes` default 6 MB; returns 413/415 `MultipartError`).
- `lib/admin-bff.js` — the guard, method/origin checks, `callAdminApi` and error
  mapping described above.
- `components/ui/` — shared primitives: `Badge`, `Button`, `ConfirmDialog`,
  `DataTable`, `EmptyState`, `ErrorState`, `FilterChips`, `FormField`,
  `InlineMessage`, `Money`, `Pagination`, `Skeleton` and `Spinner`.

Admin media is served from Cloudinary; the CSP and `next.config.js` image
allow-list include `res.cloudinary.com`.

## Routes

- `/signin` — admin sign-in.
- `/` — Overview dashboard with live people, booking, payment, payout,
  moderation, recovery and notification counters, plus recent admin activity.
- `/bookings` — operational booking queue with status, payment status and
  departure date filters, sorting and pagination.
- `/bookings/[bookingId]` — booking detail with confirm, complete, no-show and
  cancel actions.
- `/reviews` — review moderation queue with status, rating and sort filters.
- `/reviews/[reviewId]` — review detail with hide, restore and delete actions,
  plus the reports filed against that review.
- `/reviews/reports` — review report moderation queue with status and reason
  filters, report resolution and review hide/restore actions.
- `/people` — people directory with role and username filters, sorting and
  avatars.
- `/people/new` — create a traveller, guide, lead guide or administrator
  account.
- `/people/[userId]` — account details, role changes, password reset, active
  session management and soft deletion.
- `/content/destinations` — destination directory with search, sorting and
  pagination; `/content/destinations/new` and
  `/content/destinations/[destinationId]` create and edit destinations.
- `/content/attractions` — attraction directory with name/destination filters;
  `/content/attractions/new` and `/content/attractions/[attractionId]` manage
  location, highlight spots and images.
- `/content/tours` — tour directory with name, attraction and difficulty
  filters; `/content/tours/new` and `/content/tours/[tourId]` manage pricing,
  departures, itinerary locations, guides and images.
- `/finance/payments` — payment attempts with status, provider, date and sort
  filters; `/finance/payments/[paymentId]` shows provider state, booking and
  traveller links, sync/cancel/capture actions, refund creation and refund
  history with manual refund completion.
- `/finance/payouts` — payout queue with status, provider, currency and date
  filters; `/finance/payouts/new` creates manual, Paynow or Stripe Connect
  payouts; `/finance/payouts/[payoutId]` shows settlement details and
  mark-paid/mark-failed actions.
- `/finance/payout-accounts` — Stripe Connect Express accounts with status,
  capability and requirement state; `/finance/payout-accounts/[accountId]`
  shows full onboarding state and sync/onboarding-link actions. Admins can
  start onboarding for a guide or lead guide from the list.
- `/finance/ledger` — immutable charge, refund, payout and adjustment ledger
  with type, currency, direction, date and sort filters and filtered per-currency
  totals.
- `/recovery/restore-requests` — restore request queue with status, record type
  and four-eyes checks; admins approve, reject or cancel pending requests with
  optional decision notes.
- `/recovery/deleted` — deleted records by resource type with retention
  metadata, pagination and links to record detail. `/recovery/deleted/[resourceType]/[id]`
  shows summary and deletion metadata, supports restore requests and permanent
  purge, and links to the record's audit trail.
- `/recovery/audit` — searchable audit log with action, resource type, resource
  ID and batch ID filters, pagination, actor enrichment, resource links and
  expandable metadata.
- `/settings` — account identity and profile, notification preferences, active
  session management, password-reset email and workspace links. Account edits,
  session revocation and password reset use the existing People account APIs.
- `/api/session` — current admin session; `/api/session/login`, `logout`,
  `refresh` — session BFF.
- `/api/admin/me` — verified admin identity through the guarded BFF.
- `/api/admin/bookings` — guarded booking list BFF (admin list scoped by the API
  to every traveller; traveller lookup is enriched server-side).
- `/api/admin/bookings/[bookingId]` — guarded booking detail BFF.
- `/api/admin/bookings/[bookingId]/[action]` — guarded `confirm`, `complete`,
  `no-show` and `cancel` actions.
- `/api/admin/reviews` — guarded review moderation list BFF (including hidden
  reviews, with target names enriched server-side).
- `/api/admin/reviews/[reviewId]` — guarded review detail (GET) and soft delete
  (DELETE) BFF.
- `/api/admin/reviews/[reviewId]/status` — guarded hide/restore moderation BFF.
- `/api/admin/reviews/reports` — guarded report moderation queue BFF.
- `/api/admin/reviews/reports/[reportId]` — guarded report resolution BFF.
- `/api/admin/users` — guarded people list (GET) and account creation (POST)
  BFF.
- `/api/admin/users/guide-options` — guarded guide and lead-guide options for
  content assignment pickers.
- `/api/admin/users/[userId]` — guarded account detail (GET), identity update
  (PATCH) and soft delete (DELETE) BFF.
- `/api/admin/users/[userId]/role` — guarded role change.
- `/api/admin/users/[userId]/reset-password` — guarded password-reset trigger.
- `/api/admin/users/[userId]/sessions` — guarded session list and revoke-all
  actions; `/sessions/[sessionId]` revokes one session.
- `/api/admin/destinations` and `/api/admin/destinations/[destinationId]` —
  guarded destination list/create/detail/update/delete BFF routes (multipart
  create/update, query-string delete reason).
- `/api/admin/attractions` and `/api/admin/attractions/[attractionId]` — guarded
  attraction list/create/detail/update/delete BFF routes with image forwarding.
- `/api/admin/tours` and `/api/admin/tours/[tourId]` — guarded tour
  list/create/detail/update/delete BFF routes with image forwarding.
- `/api/admin/payments` — guarded payment list BFF with traveller enrichment;
  `/api/admin/payments/[paymentId]` returns detail, `/[action]` runs
  sync/cancel/capture, and `/refunds` lists or creates refunds (with a
  server-generated idempotency key).
- `/api/admin/refunds/[refundId]/complete` — guarded manual refund completion.
- `/api/admin/ledger` — guarded ledger list with totals.
- `/api/admin/payouts` and `/api/admin/payouts/[payoutId]` — guarded payout
  list/create/detail BFF; `/[payoutId]/mark-paid` and `/[payoutId]/fail`
  settle or fail a payout.
- `/api/admin/payout-accounts` and `/api/admin/payout-accounts/[accountId]` —
  guarded account list/detail BFF; `/onboarding` starts onboarding for a user,
  `/[accountId]/onboarding-link` creates a hosted link and `/[accountId]/sync`
  refreshes Stripe state.
- `/api/admin/restore-requests` — guarded restore request list/create BFF;
  `/[requestId]` decides (PATCH) or cancels (DELETE) a request.
- `/api/admin/restore-requests/deleted` — guarded deleted-record list BFF;
  `/deleted/[resourceType]/[id]` returns one record and purges it on DELETE.
- `/api/admin/audit-events` — guarded audit event list with filters, pagination
  and actor enrichment.
- `/api/admin/summary` — guarded overview summary counters and recent activity.
- `/api/admin/notifications` — guarded admin activity feed with pagination and
  actor enrichment.
- `/api/admin/notification-preferences` — guarded notification preference
  read/update BFF.
- `/api/admin/search` — guarded global search BFF fanning out to people,
  bookings, reviews, content, payments and payouts (up to 100 records per
  workspace).

Record detail screens for bookings, reviews, people, content, payments,
payouts, payout accounts and deleted records show a recent audit timeline with
links to the filtered audit log. The top-bar search trigger (Ctrl/Cmd+K) opens
a command palette for cross-workspace search and quick navigation.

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

This is the admin scaffold with the shared BFF guard, browser client, upload
parser and UI primitives in place. The bookings, review moderation, people and
content modules are wired, as are payments, refunds, payouts, payout accounts
and the ledger, plus restore requests, deleted records and the audit log.
Overview and settings are wired as well, with record audit timelines and a
global search command palette. See
[`../../docs/monorepo.md`](../../docs/monorepo.md) and
[`../../docs/admin-ui-design-guideline.md`](../../docs/admin-ui-design-guideline.md).
