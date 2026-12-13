import nodemailer from 'nodemailer';
import { captureException } from '../../lib/monitoring.js';
import { createRateLimiter } from '../../lib/rate-limit.js';
import {
  escapeHtml,
  isHoneypotFilled,
  validateContactInput,
} from '../../lib/validation.js';

// Five submissions per IP per ten minutes. Best-effort (per instance), see
// lib/rate-limit.js for the shared-store caveat.
const checkRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 5,
});

const SMTP_REQUIRED = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'CONTACT_EMAIL'];

function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];

  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }

  return req.socket?.remoteAddress || 'unknown';
}

function createTransport() {
  const port = Number(process.env.SMTP_PORT || 465);

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    // Implicit TLS on 465, STARTTLS on 587/25. Hard-coding `true` broke
    // providers that expect STARTTLS.
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

function buildMessage(value) {
  const text = [
    'New contact form submission',
    '',
    `Name: ${value.name}`,
    `Email: ${value.email}`,
    `Subject: ${value.subject}`,
    '',
    value.message,
  ].join('\n');

  const html = `
    <h2>New contact form submission</h2>
    <p><strong>Name:</strong> ${escapeHtml(value.name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(value.email)}</p>
    <p><strong>Subject:</strong> ${escapeHtml(value.subject)}</p>
    <p><strong>Message:</strong></p>
    <p>${escapeHtml(value.message).replace(/\n/g, '<br />')}</p>
  `;

  return { text, html };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const rate = checkRateLimit(clientIp(req));
  res.setHeader('X-RateLimit-Limit', '5');
  res.setHeader('X-RateLimit-Remaining', String(rate.remaining));

  if (rate.limited) {
    res.setHeader('Retry-After', String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000))));
    return res
      .status(429)
      .json({ ok: false, message: 'Too many messages. Please try again later.' });
  }

  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ ok: false, message: 'Invalid request body' });
  }

  // Hidden field: bots fill it, humans cannot see it. Pretend success.
  if (isHoneypotFilled(req.body)) {
    return res.status(200).json({ ok: true });
  }

  const { valid, errors, value } = validateContactInput(req.body);

  if (!valid) {
    return res.status(400).json({
      ok: false,
      message: 'Please correct the highlighted fields',
      errors,
    });
  }

  const missing = SMTP_REQUIRED.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    captureException(new Error('Contact form is not configured'), {
      route: '/api/contact',
      missing,
    });
    return res.status(503).json({
      ok: false,
      message: 'The contact form is temporarily unavailable. Please email us directly.',
    });
  }

  const { text, html } = buildMessage(value);

  try {
    await createTransport().sendMail({
      from: process.env.SMTP_FROM,
      to: process.env.CONTACT_EMAIL,
      replyTo: value.email,
      subject: `Contact form: ${value.subject}`,
      text,
      html,
    });

    return res.status(200).json({ ok: true, message: 'Thanks — your message has been sent.' });
  } catch (error) {
    captureException(error, {
      route: '/api/contact',
      smtpHost: process.env.SMTP_HOST,
      smtpPort: process.env.SMTP_PORT,
    });

    return res.status(502).json({
      ok: false,
      message: 'We could not send your message right now. Please try again later.',
    });
  }
}
