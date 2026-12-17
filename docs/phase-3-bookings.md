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
- `/account/bookings` lists only the signed-in user's bookings. The BFF fetches
  the API list and filters it to the signed-in account, so broader API list
  access is never exposed in this client app.
- `/account/bookings/[bookingId]` shows the price snapshot, departure, party
  size, notes, payment status, hold expiry, cancellation policy and cancel
  action. The BFF verifies ownership before returning details or cancelling.
- Cancelling calls `POST /api/bookings/:bookingId/cancel`; pending and confirmed
  bookings can be cancelled through the API, which releases capacity.

## Admin functionality

Administrator screens, booking transitions, review moderation and user/content
management are intentionally **not** part of the public app. Booking operations
are now implemented in the admin app (`apps/admin`) under `/bookings`; review
moderation and user/content management modules still need to be built there.
The API remains the authority on admin capabilities.

## Payment status

No payment is collected by the website in this phase:

- bookings start as `pending` / `unpaid`;
- the UI says so on tour and account pages;
- staff confirm bookings only after payment or arrangements have been agreed
  directly with the traveller, from the future admin application;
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
3. **Admin notifications and operations.** The API sends booking lifecycle
   notifications to travellers, but there is no admin-facing notification UI in
   this app. The future admin application should provide booking operations and
   alerts.
4. **Payments.** Phase 4 is still required before taking money online or
   replacing the manual confirmation path.
5. **Booking list scoping.** The BFF fetches the API booking list and filters it
   to the signed-in account. This keeps the public client traveller-scoped, but
   an API-level "my bookings" filter would be more efficient for large
   datasets.

## Verification

- `test/unit/bookings.test.mjs` covers money/date formatting, availability
  filtering, party limits, request/list/cancellation validation, hold countdown
  and state transitions.
- `test/unit/booking-routes.test.mjs` covers availability, signed-in-user list
  scoping, create/idempotency, sold-out error mapping, owner-scoped detail,
  cancellation and ownership enforcement.
- `npm run verify:web` covers lint, tests, build, smoke, accessibility and bundle
  budget.
