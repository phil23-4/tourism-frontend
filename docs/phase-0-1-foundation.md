# Phase 0 and Phase 1: account lifecycle and BFF foundation

This change implements the foundation from the parity plan plus the account and
authentication lifecycle features. It is deliberately frontend-only; the
backend prerequisites listed at the end are still needed before later phases.

## Phase 0 conventions

- **Server-side access only for authenticated and token-consuming calls.** New
  `/api/auth/*` and `/api/account/*` handlers use the same-origin BFF and the
  existing `createServerSession` helper. API access/refresh tokens never reach
  browser code, and expired access tokens are refreshed and retried.
- **Input-specific routes, not a wildcard proxy.** Each route validates its
  method, origin and payload before calling one API path. Public password,
  verification and restoration routes have their own per-IP rate-limit buckets.
- **JSON and multipart support.** `lib/client-request.js` is the browser fetch
  wrapper (JSON, FormData, `credentials: 'same-origin'`, structured errors).
  `lib/api.js` now forwards FormData without overriding its multipart boundary.
  `lib/multipart.js` streams requests into Node's built-in
  `Response.formData()` with a hard size cap, so no upload dependency is needed.
- **Shared validation.** Password rules live in `lib/password.js`;
  notification-preference validation lives in `lib/notifications.js`; emergency
  contacts are validated alongside the existing profile fields.
- **Deferred payment configuration.** Phase 0 originally mentioned configuring
  Stripe keys and CSP. Those changes are intentionally deferred to Phase 4 so
  the site does not ship unused third-party CSP allowances or public provider
  configuration before checkout exists.
- **Domain-specific UI helpers.** Money/status/pagination display primitives
  will be added with the booking and payment screens that consume them, so they
  match the real API statuses. The shared mutation/error layer is in place now
  because the account forms use it.

## Phase 1 features

- `/reset-password` consumes the emailed reset token and revokes sessions
  through the API.
- `/verify-email` verifies a token; the profile page displays verification state
  and can resend the email.
- `/restore-account` accepts an email, and `/restore-account?token=…` confirms
  the emailed link to create the administrator-approved restore request.
- Sign-up now handles the API's enumeration-safe `202` response. The visitor is
  told to check their inbox instead of being signed in immediately.
- Profile settings now support a profile photo (JPEG/PNG/GIF/WebP, 4 MB
  maximum — below Vercel's 4.5 MB request-body limit), emergency contacts and
  account deactivation/deletion.
- `/account/notifications` manages the API's email/SMS/WhatsApp preferences.
- Deleting an account signs the user out and sends them to the restoration
  request page. Deactivation signs the user out and explains that self-service
  reactivation is unavailable.

## Remaining API prerequisites

These are not frontend defects and should be resolved before the corresponding
later phases ship:

1. **Stripe Connect onboarding.** Payout endpoints accept a
   `providerAccountId`, but there is no API to create or onboard a Connect
   account. Payout onboarding/account linking must be built or handled
   out-of-band.
2. **Guide operations.** Guide roles can manage tours but cannot list the users
   needed to assign guides, nor list bookings for their tours. The admin app
   (`apps/admin`) can cover these until the API exposes guide-scoped access.
3. **Account reactivation.** `POST /v1/users/deactivate` disables sign-in but
   the restore-request workflow only applies to soft-deleted records. The UI
   warns users; a self-service reactivation route would be preferable if this
   is meant to be reversible.
4. **Email-change verification.** Updating an email address does not reset
   `isEmailVerified` in the current API. The profile page reflects whatever the
   API reports, but the backend should clear the flag when the address changes.
5. **First administrator.** Admin user creation requires an existing admin.
   Seed or bootstrap the first admin outside the UI.

## Verification

`npm test -w @visit-zimbabwe/web` covers the new BFF routes, multipart parsing,
browser request handling, password/preference/profile validation and the
registration `202` path. `npm run build -w @visit-zimbabwe/web`,
`npm run test:smoke -w @visit-zimbabwe/web` and
`npm run test:a11y -w @visit-zimbabwe/web` include the new public auth pages.
