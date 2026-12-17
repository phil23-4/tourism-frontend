import { getMissingEmailConfig, sendMail } from '../../lib/email.js';
import { captureException } from '../../lib/monitoring.js';
import { createRateLimiter } from '../../lib/rate-limit.js';
import { getClientIp, isSameOriginRequest } from '../../lib/request.js';
import {
  escapeHtml,
  isHoneypotFilled,
  validateBookingInquiry,
} from '../../lib/validation.js';

// Booking inquiries are higher-intent, so allow a few more than contact.
const checkRateLimit = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });

function buildMessage(value) {
  const lines = [
    'New tour booking inquiry',
    '',
    `Tour: ${value.tourName}`,
    value.tourSlug ? `Slug: ${value.tourSlug}` : null,
    value.tourUrl ? `Page: ${value.tourUrl}` : null,
    '',
    `Name: ${value.name}`,
    `Email: ${value.email}`,
    `Visitors: ${value.guests}`,
    value.startDate ? `Preferred start date: ${value.startDate}` : 'Preferred start date: flexible',
  ].filter(Boolean);

  if (value.message) {
    lines.push('', 'Message:', value.message);
  }

  const text = lines.join('\n');

  const html = `
    <h2>New tour booking inquiry</h2>
    <p><strong>Tour:</strong> ${escapeHtml(value.tourName)}</p>
    ${value.tourUrl ? `<p><strong>Page:</strong> ${escapeHtml(value.tourUrl)}</p>` : ''}
    <p><strong>Name:</strong> ${escapeHtml(value.name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(value.email)}</p>
    <p><strong>Visitors:</strong> ${escapeHtml(String(value.guests))}</p>
    <p><strong>Preferred start date:</strong> ${escapeHtml(value.startDate || 'flexible')}</p>
    ${
      value.message
        ? `<p><strong>Message:</strong></p><p>${escapeHtml(value.message).replace(/\n/g, '<br />')}</p>`
        : ''
    }
  `;

  return { text, html };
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
  res.setHeader('X-RateLimit-Limit', '5');
  res.setHeader('X-RateLimit-Remaining', String(rate.remaining));

  if (rate.limited) {
    res.setHeader('Retry-After', String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000))));
    return res.status(429).json({ ok: false, message: 'Too many inquiries. Please try again later.' });
  }

  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ ok: false, message: 'Invalid request body' });
  }

  if (isHoneypotFilled(req.body)) {
    return res.status(200).json({ ok: true });
  }

  const { valid, errors, value } = validateBookingInquiry(req.body);

  if (!valid) {
    return res.status(400).json({
      ok: false,
      message: 'Please correct the highlighted fields',
      errors,
    });
  }

  if (getMissingEmailConfig().length > 0) {
    captureException(new Error('Booking inquiries are not configured'), {
      route: '/api/booking-inquiry',
    });
    return res.status(503).json({
      ok: false,
      message: 'Booking inquiries are temporarily unavailable. Please email us directly.',
    });
  }

  const { text, html } = buildMessage(value);

  try {
    await sendMail({
      replyTo: value.email,
      subject: `Booking inquiry: ${value.tourName}`,
      text,
      html,
    });

    return res.status(200).json({
      ok: true,
      message: 'Thanks — we will confirm availability by email within one business day.',
    });
  } catch (error) {
    captureException(error, { route: '/api/booking-inquiry', tour: value.tourSlug });
    return res.status(502).json({
      ok: false,
      message: 'We could not send your inquiry right now. Please try again later.',
    });
  }
}
