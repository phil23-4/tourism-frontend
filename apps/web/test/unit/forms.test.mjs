import test from 'node:test';
import assert from 'node:assert/strict';

import bookingHandler from '../../pages/api/booking-inquiry.js';
import newsletterHandler from '../../pages/api/newsletter.js';
import {
  validateBookingInquiry,
  validateNewsletterInput,
} from '../../lib/validation.js';

// Keep the "not configured" branches under test.
delete process.env.NEWSLETTER_WEBHOOK_URL;
delete process.env.NEWSLETTER_WEBHOOK_TOKEN;
for (const key of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'CONTACT_EMAIL']) {
  delete process.env[key];
}

function mockRes() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function request(body, ip) {
  return {
    method: 'POST',
    body,
    headers: { 'x-forwarded-for': ip },
    socket: {},
  };
}

const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const validBooking = {
  name: 'Tendai Moyo',
  email: 'tendai@example.com',
  guests: 2,
  startDate: tomorrow,
  message: 'Two adults, one child.',
  tourName: 'Zambezi Sunset Cruise',
  tourSlug: 'zambezi-sunset-cruise',
};

test('validateNewsletterInput accepts a normal address', () => {
  const result = validateNewsletterInput({ email: '  Reader@Example.COM ' });
  assert.equal(result.valid, true);
  assert.equal(result.value.email, 'reader@example.com');
});

test('validateNewsletterInput rejects bad addresses', () => {
  assert.equal(validateNewsletterInput({ email: '' }).valid, false);
  assert.equal(validateNewsletterInput({ email: 'nope' }).valid, false);
});

test('validateBookingInquiry accepts a complete inquiry', () => {
  const result = validateBookingInquiry(validBooking);
  assert.equal(result.valid, true, JSON.stringify(result.errors));
  assert.equal(result.value.guests, 2);
  assert.equal(result.value.startDate, tomorrow);
});

test('validateBookingInquiry checks guests, dates and tour', () => {
  assert.equal(validateBookingInquiry({ ...validBooking, guests: 0 }).valid, false);
  assert.equal(validateBookingInquiry({ ...validBooking, guests: 99 }).valid, false);
  assert.equal(validateBookingInquiry({ ...validBooking, guests: 1.5 }).valid, false);
  assert.equal(validateBookingInquiry({ ...validBooking, startDate: yesterday }).valid, false);
  assert.equal(validateBookingInquiry({ ...validBooking, startDate: '2026-13-40' }).valid, false);
  assert.equal(validateBookingInquiry({ ...validBooking, tourName: '' }).valid, false);
});

test('booking inquiries reject non-POST requests', async () => {
  const res = mockRes();
  await bookingHandler({ method: 'GET', headers: {}, socket: {} }, res);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'POST');
});

test('booking inquiries return field errors for invalid input', async () => {
  const res = mockRes();
  await bookingHandler(request({}, '10.1.0.1'), res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
  assert.ok(res.body.errors.name);
  assert.ok(res.body.errors.email);
  assert.ok(res.body.errors.guests);
  assert.ok(res.body.errors.tourName);
});

test('booking inquiries silently drop honeypot submissions', async () => {
  const res = mockRes();
  await bookingHandler(request({ ...validBooking, company: 'Spam Ltd' }, '10.1.0.2'), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
});

test('booking inquiries return 503 when SMTP is not configured', async () => {
  const res = mockRes();
  await bookingHandler(request(validBooking, '10.1.0.3'), res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.ok, false);
});

test('newsletter rejects non-POST requests', async () => {
  const res = mockRes();
  await newsletterHandler({ method: 'GET', headers: {}, socket: {} }, res);

  assert.equal(res.statusCode, 405);
});

test('newsletter rejects invalid addresses', async () => {
  const res = mockRes();
  await newsletterHandler(request({ email: 'nope' }, '10.2.0.1'), res);

  assert.equal(res.statusCode, 400);
  assert.ok(res.body.errors.email);
});

test('newsletter drops honeypot submissions', async () => {
  const res = mockRes();
  await newsletterHandler(request({ email: 'reader@example.com', company: 'bot' }, '10.2.0.2'), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
});

test('newsletter returns 503 when no webhook is configured', async () => {
  const res = mockRes();
  await newsletterHandler(request({ email: 'reader@example.com' }, '10.2.0.3'), res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.ok, false);
});

test('newsletter forwards to the configured webhook with the bearer token', async () => {
  process.env.NEWSLETTER_WEBHOOK_URL = 'https://hooks.example.com/newsletter';
  process.env.NEWSLETTER_WEBHOOK_TOKEN = 'test-token';
  const originalFetch = globalThis.fetch;
  let captured;

  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return { ok: true, status: 200 };
  };

  try {
    const res = mockRes();
    await newsletterHandler(
      request({ email: 'reader@example.com', source: 'footer' }, '10.2.0.4'),
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(captured.options.headers.Authorization, 'Bearer test-token');
    assert.deepEqual(JSON.parse(captured.options.body).email, 'reader@example.com');
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.NEWSLETTER_WEBHOOK_URL;
    delete process.env.NEWSLETTER_WEBHOOK_TOKEN;
  }
});
