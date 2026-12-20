# Admin and Client Feature Addition Checklist

Checked against:

- **API:** `phil23-4/api-tourism` `origin/master` at `744c887`
  (admin foundation, security/roles, operational reads/analytics, admin write
  workflows, and financial operations).
- **Frontend:** `phil23-4/tourism-frontend` `origin/main` at `63ebb0b`
  (through the overview/settings and audit-timeline/global-search PRs).

Priorities: **P0** = compatibility or security risk in existing flows,
**P1** = new operational capability, **P2** = enhancement.

The API is now ahead of both panels. Much of this checklist is about wiring
new API surfaces, but the P0 items also fix existing admin/client screens that
do not understand the expanded schemas yet.

## API additions at a glance

| Area | API status | Notes |
| --- | --- | --- |
| Roles and granular permissions | Ready | Built-in and custom roles, permission catalogue, role assignment. |
| Admin MFA and security policy | Ready, except SSO | MFA login challenges/enrollment, security policy, IP allowlist, session policy, audit retention. |
| Notification outbox and retries | Ready | Read/filter outbox, inspect payload/errors, retry failed deliveries. |
| Notification templates | Ready | Draft/version/publish/archive/preview/resend. |
| Announcements | Ready for admin; client inbox missing | Audience opt-in, preview, send, cancel. Marketing preference added to notification preferences. |
| Support tickets | Partial | Admin read/reply exists. Public intake, assignment, and manual status writes are still missing. |
| Approvals and bulk operations | Partial | Generic approval/bulk framework; only deletion-batch restore/purge actions are registered. |
| Exports | Partial | Audit and accounting exporters; no general bookings/payments/users/reviews exporters. |
| Job health | Ready | Heartbeats, locks, scheduled-job statuses. |
| Webhooks | Ready | Read/filter, detail, replay failed events. |
| Deletion batches | Ready | Batch list/detail, restore/purge through approvals. |
| Media library | Ready | Upload, attach/detach, references, orphan cleanup. |
| Promotions, gift cards, deposits | Ready for admin; client checkout/redemption UI missing | Promo codes, gift cards, deposit schedules, new booking fields. |
| Reconciliation | Ready | Import settlement reports, run matches, inspect/resolve exceptions. |
| Invoices and accounting | Ready for admin; client access/PDF missing | Invoices, credit notes, accounting exports. |
| Analytics | Ready | Revenue, top tours, top destinations, conversion, cancellations/refunds, guide earnings. |
| Audit taxonomy | Expanded API, filter validation stale | New audit actions/resource types exist, but `GET /v1/audit-events` validation still only accepts the old resource types. |

## P0 compatibility drift to fix first

- [x] **Admin and client login/MFA:** both login BFFs currently expect a token
  response. `POST /v1/auth/login` can now return `202` with
  `{ mfaRequired, mfaToken, expiresAt }`, and can return tokens with
  `mfaEnrollmentRequired: true`. Add challenge verification and enrollment-gate
  handling on both panels. Both login BFFs now proxy the challenge without
  issuing session cookies, verify via `POST /v1/auth/mfa/verify`, and carry the
  enrollment flag into guarded MFA setup pages.
- [x] **Admin custom roles:** the admin app currently treats only
  `role === 'admin'` as admin-capable. **Decision:** custom roles may not enter
  the admin panel yet. `/v1/users/me` still requires the legacy `manageUser`
  right, which custom roles cannot be granted, and the API does not expose the
  caller's effective permissions. Keep the built-in `admin` gate until those
  API follow-ups land, then revisit the single `toAdminUser` check.
- [x] **People role pickers and labels:** replace the fixed
  `user/guide/leadGuide/admin` list with roles from `GET /v1/admin/roles`;
  custom roles must be assignable and visible in People and overview signage.
  The admin BFF exposes the live role catalogue to the people list/detail/new
  screens and the overview role breakdown.
- [x] **Booking payment status:** add `deposit_paid` to admin and client booking
  status helpers, filters, badges and labels.
- [x] **Admin and client notification preferences:** add the `marketing`
  preference (`default false`). Announcement delivery depends on the user
  opting in. Both preferences screens include the opt-in copy.
- [x] **Admin booking/payment/ledger fields:** display the new booking price
  breakdown and deposit state, payment `purpose`/`schedule`, and the new ledger
  types (`promo_discount`, `gift_card_issue`, `gift_card_redeem`,
  `gift_card_void`). Ledger totals still exclude promotion/gift-card movement
  until the API summary is extended.
- [x] **Audit taxonomy:** expand the admin audit action/resource-type constants
  and links. The API filter must be updated before new resource types can be
  filtered; see the API follow-ups below. Labels, action suggestions and
  resource links understand the expanded taxonomy, while the filter control
  stays on the API-supported list until that validation fix ships.

## Admin panel checklist

### 1. Security, MFA, roles and permissions

- [x] **P0 — MFA login:** handle `202 mfaRequired` from login, add a second-step
  verification route/UI using `POST /v1/auth/mfa/verify`, and explain expired
  challenges and rate limits.
- [x] **P0 — enrollment-required gate:** when login returns
  `mfaEnrollmentRequired`, route to MFA setup and keep other admin pages
  inaccessible until enrollment completes. Map `MFA_ENROLLMENT_REQUIRED` and
  `ADMIN_IP_DENIED` API errors clearly.
- [x] **P1 — MFA settings:** Settings → Security should expose MFA status,
  TOTP setup (`secret`/`otpauth` URI), confirm, recovery codes, disable and
  regenerate recovery codes. The Security tab now loads live status and adds
  setup/confirm, disable and recovery-code regeneration BFF routes.
- [x] **P1 — security policy:** Settings screen for MFA-required roles/challenge
  settings, admin IP allowlist (including static environment CIDRs as
  read-only), session policy, and audit retention. Confirm high-risk changes;
  show the policy version. The Security tab shows the version and requires
  confirmation before saving only changed sections.
- [x] **P1 — roles and permissions:** built-in/custom role list with user counts,
  grouped permission catalogue, create/edit/delete custom roles, and role
  assignment. Built-in roles are read-only. Surface the “cannot grant
  permissions you do not hold” rule and warn that role changes revoke the
  target’s sessions. The new `/roles` screen manages roles and links into
  People for assignment; People accepts a `role` filter from those links.
- [ ] **P1 — permission-aware UI:** gate navigation, pages, and action buttons
  by effective permission once custom roles are supported. This depends on the
  API exposing effective permissions to the signed-in user; see API follow-ups.
  This remains blocked on that API endpoint.

### 2. Existing admin finance/booking/audit updates

- [ ] **P1 — booking detail:** show subtotal, promotion discount, gift-card
  credit, amount due, paid amount, fully-paid date, promo redemption and
  deposit schedule. Add `deposit_paid` to booking list filters and badges.
- [ ] **P1 — payment detail/list:** show `purpose` (`full`/`deposit`/`balance`),
  linked deposit schedule and booking amount-due context.
- [ ] **P1 — ledger:** add the four new ledger types and accounts to filters,
  labels and detail display. Totals must wait for the API summary extension
  noted below.
- [ ] **P1 — audit log:** add new audit actions/resource types, resource links
  and action suggestions. Record detail timelines should support the new
  resources after the API filter fix.
- [ ] **P2 — settings copy:** remove the “reporting defaults are not exposed”
  statement once the analytics date-range UI is wired; saved reporting
  defaults are still not supported by the API.

### 3. Operations, approvals, exports and observability

- [ ] **P1 — approvals queue:** list/filter/detail, approve/reject with reason,
  four-eyes messaging, pending-action context and audit trail.
- [ ] **P1 — bulk operations:** list/filter/detail, cancel, retry failed items,
  preview/status states. The API currently registers only
  `deletion_batches.restore` and `deletion_batches.purge`; do not expose
  arbitrary action creation until an action catalogue exists.
- [ ] **P1 — deletion batches:** list/detail showing root resource, cascaded
  resource counts/states, audit events and restore requests; request batch
  restore/purge through the approval flow. Cross-link to the existing deleted
  records and restore request screens.
- [ ] **P1 — exports:** export jobs list/detail/download, auditor export action
  and status refresh. Accounting exports belong under Finance. General
  operational exports (bookings/users/reviews/payments) are not available yet.
- [ ] **P1 — job health:** health summary and per-job status (`healthy`,
  `degraded`, `stale`, `running`, `never_run`), last success/error, next
  expected run and active lock details.
- [ ] **P1 — webhooks:** list/filter/detail with attempts/error/payload state,
  and replay for failed events with a confirmation and audit trail.
- [ ] **P1 — overview additions:** surface pending approvals, failed/pending
  notifications, failed webhooks, failed exports, open support tickets and
  stale jobs using the new list endpoints. The current summary endpoint has
  not been expanded for these counters.

### 4. Communications and support

- [ ] **P1 — notification outbox:** list/filter by status/type/channel/template/
  recipient/booking/user/date, status summary counts, detail with payload and
  error state, and retry only failed deliveries.
- [ ] **P1 — notification templates:** list/filter, versioned detail, create
  draft, edit, publish, archive, preview with sample payload, and one-off
  resend to a supplied recipient. Show immutable published/archived versions.
- [ ] **P1 — announcements:** list/create/edit/preview/send/cancel with role
  and user-id audience selection, recipient estimate, sample recipients and
  mandatory marketing opt-in notice. Sending must pass `confirm=true`; support
  scheduled sends.
- [ ] **P1 — support inbox:** ticket list/filter/detail with message thread and
  reply action. Show assignment/status fields read-only; public intake and
  assignment/manual status endpoints are still missing (see API follow-ups).

### 5. Finance workflows

- [ ] **P1 — promo codes:** list/create/edit/deactivate, percentage/fixed
  discounts, currency, validity window, minimum spend, usage/per-user limits,
  first-booking flag and optional tour scope.
- [ ] **P1 — gift cards:** list/issue/detail/update expiry or recipient/void,
  transaction history and remaining balance. Codes are bearer instruments.
- [ ] **P1 — deposit schedules:** list/create/detail and booking progress;
  show deposit, balance, paid and remaining amounts.
- [ ] **P1 — reconciliation:** settlement report import, report list/detail,
  run list/detail with counts and differences, exception list/detail and
  resolution.
- [ ] **P1 — invoices and credit notes:** list/filter, issue from booking,
  inspect, void and issue credit notes. There is no invoice PDF endpoint yet.
- [ ] **P1 — accounting exports:** exporter catalogue, create/list/detail/
  download with CSV/JSONL and ledger/invoice/credit-note filters.
- [ ] **P2 — finance reporting:** include promotion and gift-card movements in
  accounting exports (available) and wait for ledger summary/analytics support
  before showing them in dashboard revenue totals.

### 6. Analytics

- [ ] **P1 — analytics screens:** revenue over time, top tours, top
  destinations, booking conversion, cancellations/refunds and guide earnings
  with date range, optional currency and granularity; highlight default
  30-day ranges and exclusive end dates.
- [ ] **P1 — overview integration:** add a reporting-period selector and
  charts/KPIs using the analytics endpoints rather than only all-time summary
  counters.

### 7. Media library

- [ ] **P1 — media browser:** search/folder/tag/status filters, upload,
  alt-text/tags edit, stable asset detail, reference list, delete, and
  dry-run/actual orphan cleanup.
- [ ] **P1 — attach/detach flows:** attach to tour/attraction images, destination
  cover and profile photo, detach references, show orphan status, and let
  content forms reuse library assets.

### 8. Search and audit enhancements

- [ ] **P2 — global search:** add new administrative entities (support tickets,
  notification outbox, templates, announcements, promo codes, gift cards,
  reconciliation runs/exceptions, invoices, roles, export jobs, webhooks and
  jobs) to the command palette where list endpoints support them.
- [ ] **P2 — audit coverage:** add audit filters for actor/date if the API
  supports them, and new resource links once the audit filter validation
  accepts the expanded taxonomy.

## Client panel checklist

### 1. Authentication and account security

- [x] **P0 — MFA login:** handle `202 mfaRequired` from `/v1/auth/login`, add
  second-factor verification, recovery-code entry and expired/rate-limited
  challenge states.
- [x] **P0 — enrollment-required gate:** handle `mfaEnrollmentRequired` and
  require MFA setup before normal account pages; surface `MFA_ENROLLMENT_REQUIRED`
  clearly.
- [ ] **P1 — MFA settings:** account Security page with MFA status, TOTP
  setup, confirm, recovery codes, disable and regenerate recovery codes.
- [ ] **P1 — session policy/error handling:** handle idle/session-expired
  responses by returning to sign-in with a clear message; review current
  session/list/revoke UI against `/v1/auth/sessions`.
- [x] **P1 — login BFF propagation:** preserve MFA challenge and enrollment
  flags through the client session BFF; do not drop them when normalizing
  `user`.

### 2. Notification preferences and announcements

- [x] **P0 — marketing preference:** add `marketing` to
  `/account/notifications` and the BFF, defaulting to off, with copy explaining
  controlled announcements. Update fallback defaults.
- [ ] **P2 — announcement inbox:** not currently possible because there is no
  public announcement list endpoint; email delivery is the only implemented
  channel.

### 3. Booking and payment financial features

- [ ] **P1 — booking creation fields:** add promo code, gift card code,
  deposit percentage and balance-due date inputs; forward them through the
  booking BFF with validation and clear API error mapping.
- [ ] **P1 — price breakdown:** show subtotal, promotion discount, gift-card
  credit, amount due, total and deposit/balance amounts; update booking
  helpers for `deposit_paid`.
- [ ] **P1 — booking detail state:** display `paidAmountMinor`,
  `fullyPaidAt`, payment status, deposit schedule and pending balance; update
  the “no payment collected online” copy when checkout is enabled.
- [ ] **P1 — payment schedule:** add BFF routes and UI for
  `GET/POST /bookings/:bookingId/payment-schedule` (owner/admin) and show
  deposit/balance installments.
- [ ] **P1 — gift-card redemption:** add `POST /bookings/:bookingId/gift-cards`
  BFF/UI for an existing booking and show the resulting credit/amount due.
- [ ] **P1 — online checkout:** the API supports full, deposit and balance
  payments; the client still has no provider checkout UI. This should be
  planned alongside deposit schedules and gift-card redemption.
- [ ] **P2 — gateway error states:** map promo, gift-card, schedule and payment
  errors into traveller-friendly copy (expired/invalid code, insufficient
  value, sold out, schedule already started, etc.).

### 4. Client-facing features blocked on more API work

- [ ] **P0/P1 — support intake and history:** public support ticket creation,
  ticket list/detail for the traveller, assignment and manual status writes
  are not implemented by the API. Owners only have contact/booking-inquiry
  email forms today.
- [ ] **P1 — invoices and credit notes:** all invoice/credit-note endpoints are
  admin-only. There is no traveller-facing invoice list, detail, download or
  PDF endpoint.
- [ ] **P1 — gift-card purchase/balance:** admin issuance and booking
  redemption exist; no public gift-card purchase, purchase history or balance
  lookup endpoint exists.
- [ ] **P2 — custom role naming:** if custom roles should appear on the client,
  the API needs a public-safe role label endpoint or the role name included in
  the user payload.

## API follow-ups and gaps discovered

These are not admin/client UI tasks; they need API/schema work before the
corresponding checklist items can be completed fully.

- [ ] **Audit filter validation:** `GET /v1/audit-events` still validates only
  the legacy 13 resource types, while the audit model now supports the expanded
  taxonomy. New admin record types cannot be filtered until this is updated.
  Consider actor/date filters as well.
- [ ] **Effective permissions on the signed-in user:** login and
  `GET /v1/users/me` do not return the caller's effective permission list.
  Add this (or a self-permissions endpoint) so admin/client UIs can enforce
  permission-aware navigation without requiring `roles.read`.
- [ ] **Public support intake and ticket workflow:** add public ticket
  creation/view and admin assignment/status transition endpoints; existing
  `support.manage` permission is not used by routes.
- [ ] **Public invoices:** add owner/admin read and download (including a PDF
  strategy if required) for invoices and credit notes.
- [ ] **Public gift-card operations:** add purchase/issue request and balance
  lookup endpoints if clients should buy or check gift cards.
- [ ] **Announcement inbox:** add a public announcement/notification feed if
  announcements should appear in-app rather than email-only.
- [ ] **SSO:** audit action names exist, but no SSO identity or provider
  endpoints are present.
- [ ] **Bulk action catalogue:** expose registered bulk actions and register
  additional actions (for example review moderation) before building a
  general bulk-action UI.
- [ ] **Operational exporters:** only `audit.events` and the three
  `accounting.*` exporters are registered. Add bookings, payments, payouts,
  people and reviews exporters if CSV export is required across the admin.
- [ ] **Ledger summary and analytics:** the new promotion/gift-card ledger
  types are recorded and exported, but ledger totals and existing analytics
  revenue formulas do not yet include them.
- [ ] **Admin overview counters:** `/v1/admin/summary` does not yet include
  approvals, support, webhook, export or job-health counters.
- [ ] **Reporting defaults/periods:** analytics accepts date ranges, but saved
  reporting defaults or shareable saved views are not in the API.
- [ ] **Reconciliation import format:** imports currently take JSON rows; add a
  CSV import path only if operators need to upload provider files directly.

## Suggested implementation order

1. **P0 compatibility:** MFA challenge/enrollment handling on both login flows;
   admin custom-role/session decision; booking `deposit_paid`; marketing
   preference; audit/ledger/booking schema updates.
2. **Admin access-control surface:** MFA settings, security policy, roles and
   permissions, permission-aware navigation.
3. **Admin operational surface:** approvals/bulk/deletion batches, notification
   outbox/templates/announcements, support read/reply, jobs, webhooks, exports,
   media library.
4. **Admin finance/reporting:** promotions, gift cards, deposit schedules,
   reconciliation, invoices, accounting exports and analytics screens.
5. **Client financial and security surface:** MFA settings, booking promo/gift/
   deposit fields, payment schedules, gift-card redemption and checkout.
6. **API follow-ups:** audit filter validation, effective permissions, public
   support intake, client invoices, gift-card operations, announcement inbox,
   SSO and additional exporters/actions.
