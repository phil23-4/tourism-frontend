# Phase 2: traveller reviews

Phase 2 adds write, edit and delete flows to the read-only review cards that
were already embedded in attraction and tour detail payloads.

## Product rule

A traveller can only write a review when both conditions are true:

1. They have a `completed` booking for the target tour, or for a tour linked to
   the target attraction.
2. The booked activity has finished. Eligibility uses the booking's
   `departureDate` plus the tour's `duration` in days, and requires a
   `completedAt` timestamp from the API's completion transition.

The same check drives the UI and the BFF's create guard. Completed
bookings that belong to someone else are never counted, even when an admin's
booking list contains every user's bookings.

## What was added

- `GET /api/reviews/eligibility` — returns the fresh target reviews, rating
  summary and review options for the signed-in traveller.
- `POST /api/reviews` — validates the target/content, checks the completed
  booking and activity end date, then forwards the review to the API with an
  `Idempotency-Key`.
- `PATCH /api/reviews/:reviewId` and `DELETE /api/reviews/:reviewId` — update or
  remove a review through the BFF, respecting the API's author/admin rights.
- `GET /api/reviews/mine` — returns the signed-in user's reviews enriched with
  target names and links.
- `components/attractions/Reviews/ReviewsSection.js` — interactive review
  section with eligibility messaging, review composer, edit/delete controls and
  moderation for administrators.
- `components/attractions/Reviews/ReviewForm.js` — accessible rating and review
  form shared by the detail pages and `/account/reviews`.
- `components/attractions/Reviews/ReviewCard.js` — shared display card with
  optional owner and moderator actions.
- `/account/reviews` — “My reviews” page, linked from the profile sidebar for
  the roles that can manage reviews.

## Role behaviour

The API grants `createReview` to `user`, `guide` and `leadGuide`, while only
`user` and `admin` can read/update/delete via the review management routes.
The UI follows those permissions:

- travellers can create, edit and delete their own reviews;
- guides can create reviews but do not get edit/delete controls or the My
  Reviews entry;
- admins cannot create reviews but can delete any review for moderation.

If guide review management is required, the API role matrix needs revisiting
before the UI can offer those controls consistently.

## API follow-up

The API currently allows a direct `POST /v1/reviews` without checking for a
completed booking. The frontend BFF blocks this for requests that pass through
the site, but the API should apply the same eligibility check server-side for
defence in depth. This is the remaining gap to close for a hard guarantee.

Detail pages remain statically generated. For signed-in visitors the review
section and rating summary refresh on mount and after a mutation, so the author
sees their change immediately. The underlying static page still revalidates on
its existing ISR schedule for visitors without a session.

## Verification

- `test/unit/reviews.test.mjs` covers validation, booking matching, activity
  completion, eligibility reasons and rating summaries.
- `test/unit/review-routes.test.mjs` covers eligibility, blocked creation,
  create/update/delete forwarding, idempotency and My Reviews enrichment.
- `npm run verify` covers lint, tests, production build, smoke, accessibility
  and bundle budget.
