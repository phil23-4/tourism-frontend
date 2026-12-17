import { captureException } from '../../lib/monitoring.js';
import { createRateLimiter } from '../../lib/rate-limit.js';
import { getClientIp, isSameOriginRequest } from '../../lib/request.js';
import {
  isHoneypotFilled,
  normalizeText,
  validateNewsletterInput,
} from '../../lib/validation.js';

// Three subscriptions per IP per ten minutes (best effort, per instance).
const checkRateLimit = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 3 });

const WEBHOOK_TIMEOUT_MS = 5000;

function webhookEndpoint() {
  const raw = process.env.NEWSLETTER_WEBHOOK_URL;
  if (!raw) return null;

  try {
    const url = new URL(raw);
    if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') {
      throw new Error('NEWSLETTER_WEBHOOK_URL must use https in production');
    }
    return url;
  } catch (error) {
    captureException(error, { route: '/api/newsletter', config: 'NEWSLETTER_WEBHOOK_URL' });
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!isSameOriginRequest(req)) {
    return res.status(403).json({ ok: false, message: 'Cross-origin request refused' });
  }

  const rate = await checkRateLimit(getClientIp(req));
  res.setHeader('X-RateLimit-Limit', '3');
  res.setHeader('X-RateLimit-Remaining', String(rate.remaining));

  if (rate.limited) {
    res.setHeader('Retry-After', String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000))));
    return res.status(429).json({ ok: false, message: 'Too many attempts. Please try again later.' });
  }

  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ ok: false, message: 'Invalid request body' });
  }

  if (isHoneypotFilled(req.body)) {
    return res.status(200).json({ ok: true });
  }

  const { valid, errors, value } = validateNewsletterInput(req.body);

  if (!valid) {
    return res.status(400).json({
      ok: false,
      message: 'Please enter a valid email address',
      errors,
    });
  }

  const endpoint = webhookEndpoint();

  if (!endpoint) {
    return res.status(503).json({
      ok: false,
      message: 'Newsletter signup is temporarily unavailable. Please try again later.',
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);
  const token = process.env.NEWSLETTER_WEBHOOK_TOKEN;
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };

  // Optional shared secret for endpoints (such as a Cloudflare Worker) that
  // must not be callable by the public without going through this route.
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: value.email,
        source: normalizeText(req.body.source) || 'website',
        subscribedAt: new Date().toISOString(),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Newsletter webhook responded ${response.status}`);
    }

    return res.status(200).json({ ok: true, message: 'Thanks — check your inbox to confirm.' });
  } catch (error) {
    captureException(error, { route: '/api/newsletter' });
    return res.status(502).json({
      ok: false,
      message: 'We could not save your subscription right now. Please try again later.',
    });
  } finally {
    clearTimeout(timeout);
  }
}
