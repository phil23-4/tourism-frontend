# Admin and Client Feature Addition Checklist

Checked against:

- **API:** `phil23-4/api-tourism` `origin/master` at `3025df4`
  (p3–p14: admin operations, security/roles, reporting, data movement,
  traveller self-service, public gift cards and gift-card reversals).
- **Frontend:** `phil23-4/tourism-frontend` `origin/main` at `fe3e276`
  (includes the P0 compatibility fixes and the admin security/MFA/roles work).

**Checklist key:** `[x]` = landed in the current frontend `main`;
`[ ]` = still to build. **P0** = compatibility/security risk;
**P1** = new capability; **P2** = enhancement.

The API has moved on again since the original checklist. The prior P0 drift is
largely fixed in the frontend (MFA, roles, marketing preference, booking
`deposit_paid`, the initial ledger types and audit taxonomy). The remaining
work is mostly the new admin surfaces and the client financial flows.

**Wave 1 status (2026-12-20):** implemented bundles 0 (permission-aware admin
UI, audit/ledger taxonomy, stale copy), 5 (admin media library), 8 (client
announcement inbox), 9 (client support centre) and 10 (traveller invoices,
share links and the public invoice view). The inline content-form asset picker
is tracked separately below.

**Wave 2A status (2026-12-21):** implemented bundle 1 (operational overview,
report catalogue/runner/controls, ledger summary, saved views, period-driven
overview performance and report links) and the admin support-management slice
of bundle 3 (ticket list/filter/detail, thread, reply, assignment, priority and
status transitions). Remaining bundle 3 items: notification outbox, templates,
announcements and comms-count links.

**Wave 2B status (2026-12-21):** implemented bundle 7 (client Security page with
MFA status/setup/confirm/recovery codes/disable/regenerate, active-session list
and revoke, and idle/expired session sign-in notices). Remaining Wave 2 tracks:
admin finance (bundle 4) and client gift cards (bundle 11), plus the bundle 3
communications remainder.

**Wave 2C status (2026-12-21):** implemented the first admin-finance slice of
bundle 4: promo codes, admin gift cards, public gift-card order exceptions and
deposit schedules. Remaining finance work is tracked for separate PRs:
invoices/credit notes, reconciliation, accounting exports and finance links.
Client gift cards (bundle 11) and the bundle 3 communications remainder are
still outstanding.

**Wave 2D status (2026-12-21):** implemented admin invoices and credit notes
(list/filter, issue from a booking, detail inspection, void and credit-note
issuance) as the next separate admin-finance PR. Still outstanding: admin
reconciliation, accounting exports and finance links, client gift cards and
the bundle 3 communications remainder.

**Wave 2E status (2026-12-21):** implemented the rest of admin finance:
reconciliation (JSON + CSV imports, reports, runs, exceptions and resolution,
with structured CSV row errors and idempotency conflict handling), accounting
exports (catalogue, create/list/detail/download for ledger, invoices and credit
notes), and finance report links. Remaining Wave 2 work: client gift cards
(bundle 11) and the bundle 3 communications remainder (notification outbox,
templates, announcements and notification-count links).

**Wave 2F status (2026-12-21):** implemented bundle 11 (client gift cards):
public product catalogue, purchase flow with idempotency, receipt-token order
status polling and fulfilment display, balance lookup, provider redirect/return
handling, and gift-card redemption on an existing traveller booking. Stripe card
confirmation remains unavailable in this repo (no Stripe.js/publishable key);
Paynow redirect + polling are supported. The bundle 3 communications remainder
is the only Wave 2 work left.

**Wave 2G status (2026-12-21):** implemented the bundle 3 communications
remainder: notification outbox (filters, status counts, detail payload/error,
failed-only retry), notification templates (list/preview, draft create/edit,
publish/archive, version history, one-off resend, immutable published
versions), and announcements (audience roles/user IDs, preview with marketing
opt-in estimate + sample recipients, confirm-gated send, scheduling and cancel).
Overview now links support/recovery notification counts to their workspaces.
**Wave 2 is complete.**

**Wave 3A status (2026-12-21):** W3-1 delivered the read-only booking financial
view: price breakdown (subtotal, promotion discount, total, gift-card credit,
amount due, paid so far, pending balance, fullyPaidAt) and a read-only payment
schedule card fed by a new `GET /api/bookings/:bookingId/payment-schedule` BFF
route. Creation fields, schedule creation, checkout and the remaining admin
operations tracks are next.

**Wave 3B status (2026-12-21):** W3-2 delivered the booking creation financial
inputs (promotion code, gift-card code, deposit percentage, balance-due date),
the `POST /api/bookings/:bookingId/payment-schedule` BFF + creation UI for
eligible bookings, idempotency-key handling, and a central traveller-friendly
error-copy map. Online checkout (W3-3) and the admin operations tracks remain.

**Wave 3C status (2026-12-21):** W3-3 delivered the traveller online checkout:
BFF routes for payment create/list/get/sync/cancel, Paynow web redirect plus
mobile-money/express instructions, full/deposit/balance amounts resolved from
the booking and its schedule (never browser-supplied), idempotent retry,
provider-return handling with status sync and polling, active-payment cancel,
and updated online-payment copy throughout the site. Stripe PaymentIntent card
confirmation remains unavailable in this repo (no Stripe.js/publishable key;
same limitation as gift-card purchase). Admin operations tracks remain.

**Wave 3D status (2026-12-21):** W3-4 delivered the admin approvals queue and
detail (status/action/operation filters, four-eyes messaging, approve/reject
with reason, vote history and audit trail) and deletion batches (list/filter,
detail with root resource, cascaded counts/states, audit events and restore
requests). Restore/purge actions enter the four-eyes approval workflow. Admin
navigation, permission map, overview link, BFF routes and smoke coverage were
updated. Bulk operations and the action catalogue remain W3-5.

**Wave 3E status (2026-12-21):** W3-5 delivered the admin bulk-operations UI:
list/filter/detail with per-item progress and results, cancel and retry-failed
actions, and a schema-driven create form built from the action catalogue's
selection/options JSON Schemas. It shows approval requirements, max items,
permissions and dry-run previews, and links approval detail to its bulk
operation. Navigation, permission mapping, smoke coverage and tests were added.
Exports/job health (W3-6) and webhooks (W3-7) remain.

**Wave 3F status (2026-12-21):** W3-6 delivered the general export centre
(permission-filtered exporter catalogue plus create form with audit,
accounting and `operations.*` filters, export list/filter/pagination, job
detail and streamed download with row-limit/expired/not-ready errors) and the
job-health surface (status summary/filter, per-job detail, last success/error,
next expected run and lock state). Navigation, permission map, overview links,
smoke coverage and tests were added. Webhooks remain W3-7.

**Wave 3G status (2026-12-21):** W3-7 delivered the admin webhooks surface:
event list/filter/pagination with status summary, detail with attempts,
errors, replay history, payment link, retained raw payload viewer, confirmation
dialog and replay of failed events with an audit trail. Navigation, permission
map, overview link, smoke coverage and tests were added. W3-8 (P2 cleanup) is
the remaining Wave 3 slice.

**Wave 3H status (2026-12-21):** W3-8 completed the P2 cleanup: the
tour/attraction content forms can pick existing media-library assets and attach
them through the media API after the record is saved (including partial-failure
warning carry-over after record creation); the global search now covers
support tickets, notification outbox/templates, announcements, promo codes,
gift cards, reconciliation runs/exceptions, invoices, roles, export jobs,
webhook events, reports/saved views and scheduled jobs. Tests and checklist
updates are included. Wave 3 is complete.

**API hardening follow-up (2026-12-25):** re-checked the frontend against
`phil23-4/api-tourism` after the AUTH-3/FIN-1–5/DATA-1–2 API update:

- Added traveller and admin verified email-change request/status/cancel UI,
  the public `/email-change/confirm` link handler, and BFF routes. Direct email
  writes on `PATCH /users/:userId` are no longer attempted.
- Added the read-only financial-integrity report and filters to the accounting
  exports page through a permission-checked admin BFF route.
- Added `requires_reconciliation` payment/refund states, `partially_reversed`
  payouts, provider-fee and gift-card-refund ledger entries, refund completion
  evidence references, reserved-refund arithmetic, and the new audit taxonomy
  entries to the admin UI.
- Added the new job heartbeat counts and run summary to job detail, allowed
  admins to author reviews as the API now does, and added the API's password
  byte limit and payment reconciliation copy.

Remaining API follow-ups in the section below are still backend gaps, not
unimplemented frontend features.

## What changed in the API since the original checklist

- **Access contract:** `GET /v1/users/me/permissions` returns effective
  granular permissions and legacy rights; a new `operational-data` permission
  group covers bookings/payments/payouts/people/reviews reads. Audit
  `resourceType` filtering now accepts the full audit taxonomy.
- **Admin discovery:** `GET /v1/admin/overview` adds permission-filtered
  counters for approvals, support, webhooks, exports and jobs;
  `GET /v1/admin/bulk-operations/actions` exposes the bulk action catalogue
  with selection/options schemas; support tickets gain assignment, priority
  and status writes.
- **Reporting:** the report registry exposes seven reports, including
  `ledger.summary`; ranges can be relative or absolute, with timezone,
  granularity, currency and limits. Saved views include defaults and stale-view
  protection.
- **Data movement:** five new `operations.*` exports (bookings, payments,
  payouts, people, reviews), exporter discovery and permission filtering, plus
  multipart CSV reconciliation imports.
- **Traveller self-service:** public support intake and threads, an announcement
  inbox, traveller invoice list/detail and share links, and a public invoice
  view.
- **Gift cards:** public product catalogue, purchase orders and balance lookup;
  refund/chargeback handling with admin exception resolution.

## API additions at a glance

| Area | API status | Notes |
| --- | --- | --- |
| Roles, granular permissions and effective permissions | Ready | Roles CRUD, permission catalogue, `/v1/users/me/permissions`. |
| Admin MFA and security policy | Ready, except SSO | MFA challenges/enrollment, policy, IP allowlist, sessions, audit retention. |
| Admin overview and bulk action catalogue | Ready | Permission-filtered facets and registered actions with schemas. |
| Notification outbox and retries | Ready | Read/filter, detail, retry failed deliveries. |
| Notification templates | Ready | Draft/version/publish/archive/preview/resend. |
| Announcements | Ready for admin and client | Admin send/preview/cancel; recipient inbox list and mark-read. |
| Support tickets | Ready for admin and client | Public intake, guest token thread, signed-in thread, assignment/priority/status. |
| Approvals and bulk operations | Ready | Approvals queue/detail, deletion-batch approvals, schema-driven bulk-operation create, dry-run preview, detail/progress, cancel and retry. |
| Exports | Ready | Audit, accounting and five `operations.*` exporters; exporter discovery. |
| Job health | Ready | Heartbeats, locks and scheduled-job statuses. |
| Webhooks | Ready | Read/filter/detail, replay failed events. |
| Deletion batches | Ready | Batch list/detail, restore/purge through approvals. |
| Media library | Ready | Upload, attach/detach, references, orphan cleanup. |
| Promotions, gift cards, deposits | Ready for admin and travellers | Promo codes, gift cards, deposit schedules, public gift-card orders and balance, traveller full/deposit/balance checkout. |
| Reconciliation | Ready | JSON or CSV settlement import, match runs, exceptions and resolution. |
| Invoices and accounting | Ready for admin and travellers | Admin invoices/credit notes; owner invoice list/detail, share links, public token view; no PDF. |
| Analytics and reporting | Ready | Six legacy analytics endpoints plus report registry, saved views and ledger summary. |
| Audit taxonomy | Ready | Audit actions/resource types expanded; API now accepts all resource types in filters. |
| Gift-card reversals | Ready | Refund/chargeback reversal handling plus admin exception queue. |

## P0 compatibility drift status

- [x] **MFA login and enrollment gate:** both admin and client login BFFs proxy
  the `202 mfaRequired` challenge, verify via `/v1/auth/mfa/verify`, and handle
  `mfaEnrollmentRequired`.
- [x] **Admin custom roles decision:** the admin app still admits only the
  built-in `admin` role. See the API follow-up below: `/v1/users/me` still
  requires legacy `manageUser`.
- [x] **People role pickers and labels** use the live role catalogue.
- [x] **Booking payment status** includes `deposit_paid`.
- [x] **Marketing notification preference** is present in admin and client forms.
- [x] **Booking/payment/ledger schema:** admin booking detail shows the new
  price breakdown, payment detail shows purpose/schedule, and the initial four
  ledger types are present.
- [x] **Audit taxonomy through p7:** the initial p3–p7 actions, resource types,
  labels and links are present. The newer p8–p14 additions are still needed;
  see below.
- [x] **Audit filter list:** replace the still-narrow
  `AUDIT_FILTER_RESOURCE_TYPES` list now that the API accepts the full taxonomy.
- [x] **New gift-card ledger types:** add `gift_card_purchase` and
  `gift_card_reversal` to the admin finance type labels/filters.
- [x] **Audit p8–p14 taxonomy:** add the new resource types (`saved_report_view`,
  `gift_card_order`, `gift_card_order_reversal`, `gift_card_order_exception`,
  `invoice_share_link`) and new actions including `report_view.*`,
  `support.ticket_priority_changed`, `gift_card.order_*`,
  `gift_card.reversal_recorded`, `gift_card.exception_*`, and
  `invoice.share_created` / `invoice.share_revoked`.
- [x] **Outdated settings copy:** the admin settings “Audit and reporting” text
  still says reporting periods and saved defaults are not exposed. They are now
  exposed. Update the copy and link to Reports. (Copy and the Reports link are now updated.)

## Admin panel checklist

### 1. Access, security and permissions

- [x] **P0 — MFA login:** challenge verification and expired/rate-limited states.
- [x] **P0 — enrollment-required gate:** guard MFA setup before other pages.
- [x] **P1 — MFA settings:** status, TOTP setup, confirm, recovery codes,
  disable and regenerate.
- [x] **P1 — security policy:** MFA-required roles, challenge settings, IP
  allowlist, session policy and audit retention.
- [x] **P1 — roles and permissions:** role list/create/edit/delete, grouped
  permission catalogue and role assignment. Built-in roles are read-only.
- [x] **P1 — People role pickers and labels** are driven by `/v1/admin/roles`.
- [x] **P1 — permission-aware UI:** use `/v1/users/me/permissions` (no-store)
  for navigation, page access and action buttons; refresh after role changes.
  The roles page note that says the API does not expose effective permissions
  is now stale.
- [ ] **P1 — custom-role admin access:** `/v1/users/me` still requires legacy
  `manageUser`, which custom roles cannot hold. Keep the built-in admin gate
  until that API endpoint accepts any authenticated caller or exposes an
  equivalent self-profile route.
- [ ] **P2 — SSO UI:** no API exists yet (see API follow-ups).

### 2. Existing schema alignment

- [x] **P1 — booking detail:** subtotal, promotion discount, gift-card credit,
  amount due and paid amount are displayed; `deposit_paid` is in labels/filters.
- [x] **P1 — payment detail/list:** `purpose` and deposit schedule are shown.
- [x] **P1 — ledger base additions:** the initial four promo/gift-card ledger
  types and accounts are present.
- [x] **P1 — audit taxonomy (through p7):** labels, links and action suggestions
  cover the initial p3–p7 taxonomy.
- [x] **P1 — audit taxonomy (p8–p14):** add the missing resource types and
  actions for report views, support priority, public gift-card orders,
  reversals/exceptions and invoice share links.
- [x] **P1 — ledger additions from p13/p14:** add `gift_card_purchase` and
  `gift_card_reversal` labels and filters to the finance ledger UI.
- [x] **P1 — audit filtering:** widen resource-type filters now that the API
  validates the expanded set; update tests and the stale comment in
  `recovery.js`.
- [x] **P2 — retired copy:** update the settings reporting note and any role
  copy referring to missing effective-permission support.

### 3. Admin overview, reporting and saved views

- [x] **P1 — operational overview:** call `GET /v1/admin/overview` and render
  only the returned facets (approvals, support, webhooks, exports, jobs).
  Handle a permission-less caller's `403 PERMISSION_DENIED` rather than zero
  counters. Keep `GET /v1/admin/summary` for the legacy totals; the new endpoint
  is the permission-filtered operational view.
- [x] **P1 — report catalogue and runner:** list `GET /v1/admin/reports`, run any
  report from its definition, and expose the six analytics reports plus
  `ledger.summary`.
- [x] **P1 — report controls:** relative ranges (`7d`, `30d`, `90d`, `180d`,
  `365d`) or absolute `from`/`to`, timezone (default `Africa/Harare`),
  currency, limits, granularity, and display the server-resolved parameters.
- [x] **P1 — ledger summary:** show cash movements, promotion discounts, and
  gift-card purchases/issues/redemptions/voids/reversals/liability movement.
  Use this report instead of the legacy ledger totals for the new types.
- [x] **P1 — saved views:** list, create, run, update and delete; default view
  and rename; show the `stale` flag and handle `409 REPORT_VIEW_STALE`.
- [x] **P1 — analytics dashboard integration:** let the overview's reporting
  period drive the existing KPI cards/charts; keep server defaults visible.
- [x] **P2 — report links:** link from overview cards to reports, ledger summary
  and saved views.

### 4. Operations, approvals, exports and observability

- [x] **P1 — approvals queue:** list/filter/detail, approve/reject with reason,
  four-eyes messaging and audit trail.
- [x] **P1 — bulk operations:** list/filter/detail, preview/dry-run, cancel and
  retry failed items, status states.
- [x] **P1 — bulk action catalogue:** fetch
  `GET /v1/admin/bulk-operations/actions`, drive the create form from
  `selectionSchema`/`optionsSchema`, and respect `requiresApproval`,
  `supportsDryRun` and `maxItems`. Only deletion-batch restore/purge actions
  are registered so far.
- [x] **P1 — deletion batches:** list/detail with root resource, cascaded
  resource counts/states, audit events and restore requests; request
  restore/purge through approval.
- [x] **P1 — exports:** export jobs list/detail/download, permission-filtered
  exporter choices (`GET /v1/admin/exports/exporters`), and filters for
  bookings, payments, payouts, people and reviews. Keep the accounting/audit
  export paths and row-limit errors.
- [x] **P1 — job health:** health summary and per-job status (`healthy`,
  `degraded`, `stale`, `running`, `never_run`), last success/error, next
  expected run and locks.
- [x] **P1 — webhooks:** list/filter/detail with attempts/error/payload state,
  and replay failed events with confirmation and audit trail.

### 5. Communications and support

- [x] **P1 — notification outbox:** list/filter by status/type/channel/template/
  recipient/booking/user/date, status counts, detail with payload and error,
  retry only failed deliveries.
- [x] **P1 — notification templates:** list/filter, versioned detail, create
  draft, edit, publish, archive, preview with sample payload and one-off
  resend. Show immutable published/archived versions.
- [x] **P1 — announcements:** list/create/edit/preview/send/cancel, audience
  roles/user IDs, recipient estimate, sample recipients and mandatory marketing
  opt-in notice. Sending requires `confirm=true`; support scheduled sends.
- [x] **P1 — support inbox:** ticket list/filter/detail with message thread,
  reply action, and the new category filter.
- [x] **P1 — support management:** assign/unassign, change priority and
  transition status on `PATCH /v1/admin/support-tickets/:ticketId` using
  `expectedStatus` for optimistic conflict handling. Enforce the allowed
  transitions and surface `409 SUPPORT_TICKET_STALE`; assignees must be active
  with `support.read`.
- [x] **P2 — customer communications visibility:** link support and notification
  counts from the new permission-filtered overview.

### 6. Finance and ledger

- [x] **P1 — promo codes:** list/create/edit/deactivate with percentage/fixed
  discounts, currency, validity, minimum spend, usage/per-user limits,
  first-booking flag and tour scope.
- [x] **P1 — gift cards:** list/issue/detail/update/void, transaction history,
  source-order context where available and remaining balance.
- [x] **P1 — public gift-card order exceptions:** list open/resolved shortfalls
  from refunds/chargebacks and record a resolution. Note: no general admin
  list/detail of public gift-card orders is exposed yet.
- [x] **P1 — deposit schedules:** list/create/detail and booking progress with
  deposit, balance, paid and remaining amounts.
- [x] **P1 — reconciliation:** JSON import, CSV import (multipart `file`,
  provider, period start/end, optional source), reports, runs, exceptions and
  resolution. Show CSV row errors and duplicate/idempotency conflicts.
- [x] **P1 — invoices and credit notes:** list/filter, issue from booking,
  inspect, void and issue credit notes. No admin share-link management or PDF
  endpoint is available.
- [x] **P1 — accounting exports:** exporter catalogue, create/list/detail/
  download for ledger, invoices and credit notes with CSV/JSONL and filters.
- [x] **P1 — ledger additions:** add the p13/p14 types and build the new ledger
  summary report rather than relying on the legacy ledger totals.
- [x] **P2 — finance reports:** link accounting exports and ledger summary from
  the reporting area.

### 7. Media library

- [x] **P1 — media browser:** search/folder/tag/status filters, upload,
  alt-text/tags edit, asset detail, reference list, delete, and dry-run/actual
  orphan cleanup.
- [x] **P1 — attach/detach flows:** attach tour/attraction images, destination
  cover and profile photo; detach references; show orphan status (all via the
  Media library page).
- [x] **P2 — content-form asset picker:** let the tour/attraction content forms
  reuse library assets inline. The API strips image JSON fields during content
  validation, so this needs an attach after save or an API change. (Delivered in
  W3-8 via an attach-after-save flow, including partial-failure warnings.)

### 8. Search and audit enhancements

- [x] **P2 — global search:** add new administrative entities (support tickets,
  notification outbox/templates, announcements, promo codes, gift cards,
  reconciliation runs/exceptions, invoices, roles, export jobs, webhooks,
  reports/saved views and jobs) where list endpoints support them.
- [ ] **P2 — audit filters:** add actor/date filters if the API adds them;
  widen resource-type filtering now that the API supports the full taxonomy.

## Client panel checklist

### 1. Authentication, security and preferences

- [x] **P0 — MFA login:** second-factor verification, recovery code and
  expired/rate-limited challenge states.
- [x] **P0 — enrollment-required gate:** force MFA setup before normal account
  pages.
- [x] **P1 — login BFF propagation:** preserve MFA challenge/enrollment flags
  through the client session BFF.
- [x] **P0 — marketing preference:** added to `/account/notifications` and the
  client BFF, defaulting to off.
- [x] **P1 — MFA settings:** account Security page with status, TOTP setup,
  confirm, recovery codes, disable and regenerate recovery codes.
- [x] **P1 — session policy/error handling:** handle idle/session-expired
  responses by returning to sign-in with clear copy; review session list/revoke
  UI against `/v1/auth/sessions`.

### 2. Announcement inbox

- [x] **P1 — inbox:** add an account inbox calling
  `GET /v1/users/me/announcements` with cursor pagination and `unreadCount`.
- [x] **P1 — mark read:** call
  `POST /v1/users/me/announcements/:announcementId/read` and optimistically
  update the unread count; only sent-to-recipient deliveries appear (no
  backfill for announcements sent before the feature existed).
- [x] **P2 — navigation:** add an Inbox/Announcements entry to the account nav
  with unread badge.

### 3. Support centre

- [x] **P1 — public intake:** add a support form calling
  `POST /v1/support/tickets` with subject, message, optional category
  (`booking`, `payment`, `account`, `tour`, `other`) and requester name/email/
  phone. Signed-in users are linked to the ticket and use their account email;
  anonymous users must supply email.
- [x] **P1 — guest receipt token:** capture the one-time `accessToken` returned
  to guests, retain it for the 30-day validity window, and send it as
  `X-Support-Access-Token` on subsequent thread requests. Handle the token link
  in the email fragment without losing it.
- [x] **P1 — requester thread:** read a ticket and add follow-up messages using
  owner Bearer auth or the guest token. Show customer-visible messages and
  ticket status; follow-ups reopen `new`/`pending`/`resolved` and closed
  tickets return `409 SUPPORT_TICKET_CLOSED`.
- [x] **P1 — intake UX:** surface rate-limit and validation feedback; never send
  status, priority, assignee, internal tags or user ID from the client.
- [ ] **P2 — ticket history:** a signed-in “my tickets” list endpoint does not
  exist yet; only per-ticket access is available.

### 4. Traveller invoices and share links

- [x] **P1 — invoice list/detail:** call `GET /v1/users/me/invoices` and
  `GET /v1/users/me/invoices/:invoiceId`; show saved snapshot, line items,
  amounts, dates and issued credit notes. Add “My invoices” to account nav.
- [x] **P1 — share links:** create, list and revoke links; creating accepts
  `expiresInDays` (1–90, default 30) and returns the token once. Show expiry,
  active/revoked state and never rely on list responses for the token.
- [x] **P1 — public invoice view:** add an unauthenticated route for
  `GET /v1/public/invoices/:token`, handle `404 INVOICE_SHARE_NOT_FOUND`, use
  no-store/no-referrer behaviour and present the redacted invoice with void
  status.
- [x] **P2 — PDF / print:** there is no invoice PDF endpoint; a browser print
  layout is the only frontend-side option unless the API adds one.

### 5. Gift cards

- [x] **P1 — catalogue:** call `GET /v1/gift-cards/products` and show only
  server-authoritative fixed amounts, currencies and available providers.
- [x] **P1 — purchase flow:** create an order with `productId`, provider and
  optional payment method/phone plus purchaser/recipient details. Do not send
  amounts or currency; support `Idempotency-Key` and retries.
- [x] **P1 — order status:** store the one-time `receiptToken` and poll
  `GET /v1/gift-cards/orders/:orderId` with
  `X-Gift-Card-Receipt-Token`; handle `pending_payment`, `paid`, `fulfilled`,
  `failed`, `cancelled`, `expired` and reversed states. Show the card code and
  balance after fulfilment.
- [x] **P1 — balance lookup:** call `POST /v1/gift-cards/balance` with code plus
  purchaser or recipient email; treat all missing/mismatched pairs as the same
  not-found response and show the returned balance/expiry.
- [x] **P1 — purchase checkout:** handle provider checkout redirect and return
  states; a provider-start failure should be shown as a safe error.
- [x] **P1 — booking redemption:** redemption on an existing booking
  (`POST /v1/bookings/:bookingId/gift-cards`) is still not in the client UI.

### 6. Booking and payment financial features

- [x] **P1 — booking creation fields:** promo code, gift card code, deposit
  percentage and balance-due date, validated and forwarded through the booking
  BFF.
- [x] **P1 — price breakdown:** subtotal, promotion discount, gift-card credit,
  amount due, total, deposit/balance amounts and `deposit_paid` status.
- [x] **P1 — booking detail state:** `paidAmountMinor`, `fullyPaidAt`, payment
  status, deposit schedule and pending balance; update the “no payment collected
  online” copy when checkout is enabled. (Read-only state delivered in W3-1;
  the online-payment copy was updated with the checkout slice.)
- [x] **P1 — payment schedule:** BFF routes and UI for
  `GET/POST /bookings/:bookingId/payment-schedule` and deposit/balance
  installments. (Read-only GET BFF + schedule summary delivered in W3-1; POST
  creation UI delivered in W3-2.)
- [x] **P1 — gift-card redemption:** BFF/UI for
  `POST /bookings/:bookingId/gift-cards` and the resulting credit/amount due.
  (Delivered in Wave 2F; linked from booking details.)
- [x] **P1 — online checkout:** the API supports full, deposit and balance
  payments; the traveller checkout now handles the next installment amount,
  Paynow redirect and return/sync/polling states. Stripe card confirmation is
  not available in this repo (no Stripe.js/publishable key).
- [x] **P2 — gateway error states:** map promo, gift-card, schedule and payment
  errors to traveller-friendly copy. (Delivered across W3-2/W3-3 and used by
  booking creation, schedule creation and checkout.)

## API follow-ups and gaps still open

These are not UI tasks. Many follow-ups from the original checklist are now
resolved (effective permissions endpoint, full audit filter, public support,
invoices/share links, gift-card purchase/balance, announcement inbox, bulk
action catalogue, operational exporters, reporting saved views, CSV
reconciliation, ledger summary). The remaining ones are:

- [ ] **Admin custom-role panel support:** `/v1/users/me` still requires the
  legacy `manageUser` right, which custom roles cannot be granted. Allow any
  authenticated caller to resolve their own profile or add an equivalent
  self-profile route if custom roles should use the panel.
- [ ] **SSO:** audit action names exist, but no SSO identity/provider endpoints.
- [ ] **Signed-in support ticket list:** only per-ticket access by ID or guest
  token exists; add a “my tickets” list if account support history is required.
- [ ] **Invoice PDFs:** travellers can view and share invoices, but no PDF
  generation/download endpoint exists.
- [ ] **Admin gift-card order visibility:** only refund/chargeback exception
  list/resolve routes exist; add admin order list/detail for public purchases.
- [ ] **Admin invoice share-link oversight:** travellers can create/revoke share
  links; admins have no share-link list/revoke surface.
- [ ] **Bulk actions:** the catalogue exists, but only deletion-batch
  restore/purge actions are registered. Add review/booking/etc. actions as
  needed.
- [ ] **Audit filters:** actor and date filters are still absent (resource-type
  filtering is now fixed).
- [ ] **Legacy ledger totals:** the legacy `/v1/payments/ledger` totals and
  legacy analytics revenue definition still exclude the new promo/gift-card
  types; use `ledger.summary`/the reporting registry for the complete movement
  picture.
- [ ] **Chargeback restoration:** won chargeback restorations are not automated;
  the API documents a manual adjustment plus exception resolution workflow.

## Suggested implementation order

1. **Client additions already unblocked by the API:** announcement inbox,
   support centre, traveller invoices/share links, gift-card purchase/balance.
2. **Admin access and reporting:** use `/v1/users/me/permissions` for gating,
   wire `/v1/admin/overview`, report runner, ledger summary and saved views.
3. **Admin finance and data movement:** gift-card order exceptions and new
   ledger types, CSV reconciliation, operational export kinds/filters.
4. **Admin operational surface:** approvals/bulk action catalogue, notification
   outbox/templates/announcements, support management, jobs, webhooks, exports,
   media library.
5. **Client booking financial flows:** promo/gift-card/deposit fields, price
   breakdown, payment schedule, gift-card redemption and checkout.
6. **API follow-ups:** custom-role admin access, SSO, support ticket list,
   invoice PDFs, admin gift-card order list, additional bulk actions and
   remaining audit filters.
