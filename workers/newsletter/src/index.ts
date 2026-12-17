// Cloudflare Worker for newsletter signups.
//
// The site's /api/newsletter route POSTs:
//   { email, source, subscribedAt, userAgent }
// This Worker validates the request, optionally records the subscriber in KV,
// and sends a welcome email through Cloudflare Email Service.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY_BYTES = 8 * 1024;

interface SendEmail {
  send(message: {
    to: string;
    from: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<{ messageId: string }>;
}

interface SubscriberStore {
  put(key: string, value: string): Promise<void>;
}

interface Env {
  EMAIL: SendEmail;
  NEWSLETTER_WEBHOOK_SECRET?: string;
  FROM_ADDRESS?: string;
  SUBSCRIBERS?: SubscriberStore;
}

function json(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(body), { ...init, headers });
}

function errorStatus(code: string | undefined): number {
  if (code === 'E_RATE_LIMIT_EXCEEDED' || code === 'E_DAILY_LIMIT_EXCEEDED') return 429;
  if (code === 'E_RECIPIENT_NOT_ALLOWED' || code === 'E_RECIPIENT_PLAN_RESTRICTED') return 403;
  if (code === 'E_SENDER_NOT_VERIFIED' || code === 'E_SENDER_DOMAIN_NOT_AVAILABLE') return 503;
  if (code === 'E_SENDER_DOMAIN_NOT_CONFIGURED' || code === 'E_EMAIL_SENDING_NOT_READY') return 503;
  return 502;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') {
      return json(
        { ok: false, error: 'method_not_allowed' },
        { status: 405, headers: { Allow: 'POST' } }
      );
    }

    if (!env.NEWSLETTER_WEBHOOK_SECRET) {
      console.error('NEWSLETTER_WEBHOOK_SECRET is not configured');
      return json({ ok: false, error: 'not_configured' }, { status: 500 });
    }

    if (!env.FROM_ADDRESS) {
      console.error('FROM_ADDRESS is not configured');
      return json({ ok: false, error: 'not_configured' }, { status: 500 });
    }

    const authorization = request.headers.get('Authorization') || '';
    if (authorization !== `Bearer ${env.NEWSLETTER_WEBHOOK_SECRET}`) {
      return json({ ok: false, error: 'unauthorized' }, { status: 401 });
    }

    if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) {
      return json({ ok: false, error: 'unsupported_media_type' }, { status: 415 });
    }

    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return json({ ok: false, error: 'payload_too_large' }, { status: 413 });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch (error) {
      return json({ ok: false, error: 'invalid_json' }, { status: 400 });
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return json({ ok: false, error: 'invalid_body' }, { status: 400 });
    }

    const { email: rawEmail, source: rawSource, userAgent: rawUserAgent } = payload as {
      email?: unknown;
      source?: unknown;
      userAgent?: unknown;
    };

    const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return json({ ok: false, error: 'invalid_email' }, { status: 400 });
    }

    const source = typeof rawSource === 'string' ? rawSource.trim().slice(0, 60) || 'website' : 'website';
    const userAgent =
      typeof rawUserAgent === 'string' ? rawUserAgent.slice(0, 300) : '';

    if (env.SUBSCRIBERS) {
      try {
        await env.SUBSCRIBERS.put(
          `subscriber:${email}`,
          JSON.stringify({
            email,
            source,
            subscribedAt: new Date().toISOString(),
            userAgent,
          })
        );
      } catch (error) {
        console.error('Could not store newsletter subscriber', error);
        return json({ ok: false, error: 'storage_failed' }, { status: 502 });
      }
    }

    try {
      const result = await env.EMAIL.send({
        to: email,
        from: env.FROM_ADDRESS,
        subject: "You're subscribed — Visit Zimbabwe",
        html: [
          '<h1>Welcome to Visit Zimbabwe</h1>',
          '<p>Thanks for subscribing to our newsletter. We will send you occasional',
          'travel inspiration, new destinations and offers.</p>',
          '<p>If you did not request this, you can safely ignore this email.</p>',
        ].join(''),
        text: [
          'Welcome to Visit Zimbabwe',
          '',
          'Thanks for subscribing to our newsletter. We will send you occasional',
          'travel inspiration, new destinations and offers.',
          '',
          'If you did not request this, you can safely ignore this email.',
        ].join('\n'),
      });

      return json({ ok: true, messageId: result.messageId });
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : undefined;
      const message = error instanceof Error ? error.message : String(error);

      console.error('Newsletter welcome email failed', { code, message });
      return json({ ok: false, error: code || 'email_send_failed' }, { status: errorStatus(code) });
    }
  },
} satisfies {
  fetch(request: Request, env: Env): Promise<Response>;
};
