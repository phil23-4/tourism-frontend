# Newsletter Worker

Cloudflare Worker used by `POST /api/newsletter`. It validates the signup,
optionally stores the subscriber in Workers KV, and sends a welcome email with
Cloudflare Email Service.

## Prerequisites

- The sender domain of `FROM_ADDRESS` (for example `app.phillipchapita.com`) is
  onboarded for **Email Sending** in Cloudflare Email Service.
- `FROM_ADDRESS` matches an entry in the binding's `allowed_sender_addresses`
  in `wrangler.jsonc`.
- For real newsletter signups, the Cloudflare account must be on the Workers
  Paid plan. On the Free plan, Email Sending only delivers to verified
  destination addresses in your own account.

## Configure

```bash
cd workers/newsletter

# Wrangler, TypeScript and the Workers types
npm install

# Shared secret that /api/newsletter sends as "Authorization: Bearer ..."
npx wrangler secret put NEWSLETTER_WEBHOOK_SECRET

# Optional, for persisting subscribers:
npx wrangler kv namespace create NEWSLETTER_SUBSCRIBERS
# Copy the printed id into wrangler.jsonc, uncommenting kv_namespaces.

npx wrangler deploy
```

To use a different sender address, change both `vars.FROM_ADDRESS` and the
matching entry in `send_email[].allowed_sender_addresses` in `wrangler.jsonc`.

If you deploy the Worker from the Cloudflare dashboard instead, paste
`src/index.ts` into the editor and add:

- a `send_email` binding named `EMAIL`, restricted to your `FROM_ADDRESS`
- a plain-text variable named `FROM_ADDRESS`
- a secret named `NEWSLETTER_WEBHOOK_SECRET`
- optionally, a KV namespace binding named `SUBSCRIBERS`

## Connect the site

Set both variables in `.env.local` and in Vercel (Production and Preview), then
redeploy:

```env
NEWSLETTER_WEBHOOK_URL=https://<your-worker>.<subdomain>.workers.dev
NEWSLETTER_WEBHOOK_TOKEN=<same value as NEWSLETTER_WEBHOOK_SECRET>
```

## Test

```bash
curl "https://<your-worker>.<subdomain>.workers.dev" \
  -X POST \
  -H "Authorization: Bearer $NEWSLETTER_WEBHOOK_SECRET" \
  -H "Content-Type: application/json" \
  --data '{"email":"reader@example.com","source":"website"}'
```

A successful response is:

```json
{ "ok": true, "messageId": "..." }
```

The Worker returns `401` for a missing/wrong token, `400` for an invalid email,
`405` for non-POST requests, and `429`/`502`/`503` for Cloudflare send failures.

## Typecheck

```bash
npm run typecheck
```

CI runs this for every pull request.

## Notes

- The welcome email is transactional; the current Worker does not implement
  double opt-in or unsubscribe links. Add both before sending recurring
  marketing email.
- If `SUBSCRIBERS` is not bound, signups send the welcome email but are not
  persisted anywhere. Bind KV (or replace it with D1) before relying on the
  list.
