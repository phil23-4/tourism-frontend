# Phase 3: tour bookings and availability

Phase 3 replaces the email-only path for tours with published departures with
real availability and booking records. Tours without departures, and the
availability fallback, keep the email inquiry form.

## User flow

- Tour detail pages load live availability from `GET /api/tours/:tourId/availability`.
- The traveller picks a published future departure and a party size up to the
  remaining capacity and the tour maximum.
- Signed-in travellers can reserve places. `POST /api/bookings` validates the
  request, forwards it to the API with an `Idempotency-Key`, and creates a
  pending booking.
- Pending bookings hold capacity for the period returned in `holdExpiresAt`.
  The account booking list and detail page show a live hold countdown.
- `/account/bookings` lists only the signed-in user's bookings. The BFF passes
  `mine=1` and, for admin accounts, filters the admin-wide API list to the
  admin's own records for this page.
- `/account/bookings/[bookingId]` shows the price snapshot, departure, party
  size, notes, payment status, hold expiry, cancellation policy and cancel
  action.
- Cancelling calls `POST /api/bookings/:bookingId/cancel`; pending and confirmed
  bookings can be cancelled through the API, which releases capacity.

## Admin flow

`/admin/bookings` is an admin-only queue with status filters. The BFF enriches
the API's booking list with traveller details so operators can identify each
reservation. Admins can:

- confirm a pending booking (unless its hold has expired);
- mark a confirmed booking completed; or
- mark a confirmed booking as a no-show.

Each transition goes through `/api/admin/bookings/:bookingId/:action`, which
requires an admin role in the BFF and relies on the API's `manageBookings`
authorization. Completed bookings feed the Phase 2 review eligibility rule; the
review remains unavailable until the activity end date has passed.

## Payment status

No payment is collected by the website in this phase:

- bookings start as `pending` / `unpaid`;
- the UI says so on tour, account and admin pages;
- administrators confirm only after payment or arrangements have been agreed
  directly with the traveller;
- Phase 4 will add provider checkout, payment state handling and refunds.

The terms and privacy pages were updated to describe online reservation
requests, holds and the booking data recorded, without claiming that payments
are processed.

## Operations and API follow-ups

1. **Hold expiry job.** `bookings:expire-holds` must run on its schedule;
   otherwise expired pending holds are not transitioned to cancelled and their
   capacity is not released.
2. **Expired-hold confirmation.** The API currently accepts
   `POST /v1/bookings/:id/confirm` for a pending booking even after
   `holdExpiresAt`. The UI hides the confirm action after expiry; the API should
   reject it too for defense in depth.
3. **Admin notifications.** The API sends booking lifecycle notifications to
   travellers, but the UI has no push/email alert to admins for new pending
   bookings. Operators need to monitor `/admin/bookings` or add an API
   notification until Phase 5.
4. **Payments.** Phase 4 is still required before taking money online or
   replacing the manual confirmation path.
5. **Admin account list filtering.** The API's admin list endpoint has no user
   filter, so the BFF fetches the admin list and filters for `mine=1`. This is
   correct for the account page but should become an API-level filter for large
   datasets.

## Verification

- `test/unit/bookings.test.mjs` covers money/date formatting, availability
  filtering, party limits, request/list/cancellation validation, hold countdown
  and state transitions.
- `test/unit/booking-routes.test.mjs` covers availability, list/admin
  enrichment, admin own-bookings filtering, create/idempotency, sold-out error
  mapping, detail, cancellation and admin transition authorization.
- `npm run verify` covers lint, tests, build, smoke, accessibility and bundle
  budget.
