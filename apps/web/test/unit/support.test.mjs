import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SUPPORT_ACCESS_TOKEN_MAX_LENGTH,
  SUPPORT_TOKEN_STORAGE_KEY,
  SUPPORT_TOKEN_TTL_MS,
  forgetSupportAccessToken,
  formatSupportDate,
  loadSupportAccessToken,
  parseSupportAccessTokenHeader,
  readSupportTokenFromHash,
  saveSupportAccessToken,
  supportCategoryLabel,
  supportErrorDetails,
  supportStatusLabel,
  validateSupportIntake,
  validateSupportReply,
} from '../../lib/support.js';
import { buildRobots, buildSitemap } from '../../lib/seo.js';

const TICKET_ID = '64b7a2f0f1a2b3c4d5e6f711';
const OTHER_TICKET_ID = '64b7a2f0f1a2b3c4d5e6f712';
const NOW = 1_800_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    size: () => data.size,
  };
}

const GUEST = {
  subject: '  Refund question  ',
  category: 'payment',
  message: '  Hello there,\nI need help with a refund.  ',
  name: '  Tendai Moyo  ',
  email: '  Tendai@Example.com  ',
  phone: '  +263 77 100 1001  ',
};

test('validateSupportIntake normalises a guest request', () => {
  const result = validateSupportIntake(GUEST, { signedIn: false });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, {
    subject: 'Refund question',
    category: 'payment',
    message: 'Hello there,\nI need help with a refund.',
    name: 'Tendai Moyo',
    email: 'tendai@example.com',
    phone: '+263 77 100 1001',
  });
});

test('validateSupportIntake defaults category and omits empty optional fields', () => {
  const result = validateSupportIntake({
    subject: 'Help me',
    message: 'Please help',
    email: 'traveller@example.com',
    category: '',
    name: '   ',
    phone: '',
  });

  assert.equal(result.valid, true);
  assert.equal(result.value.category, 'other');
  assert.equal('name' in result.value, false);
  assert.equal('phone' in result.value, false);
  assert.deepEqual(Object.keys(result.value).sort(), [
    'category',
    'email',
    'message',
    'subject',
  ]);
});

test('validateSupportIntake requires an email from guests but not signed-in travellers', () => {
  const guest = validateSupportIntake({ subject: 'Help me', message: 'Hello' });
  assert.equal(guest.valid, false);
  assert.match(guest.errors.email, /email/i);
  assert.equal('email' in guest.value, false);

  const signedIn = validateSupportIntake(
    {
      subject: 'Account help',
      message: 'Hello',
      email: 'not-an-email',
    },
    { signedIn: true }
  );
  assert.equal(signedIn.valid, true);
  assert.equal('email' in signedIn.value, false);
});

test('validateSupportIntake whitelists request fields and drops internal ones', () => {
  const result = validateSupportIntake(
    {
      ...GUEST,
      status: 'closed',
      priority: 'urgent',
      assigneeId: 'staff-1',
      tags: ['vip'],
      userId: 'another-user',
      user: 'another-user',
      internalNote: 'do not forward',
    },
    { signedIn: false }
  );

  assert.equal(result.valid, true);
  assert.deepEqual(Object.keys(result.value).sort(), [
    'category',
    'email',
    'message',
    'name',
    'phone',
    'subject',
  ]);
  assert.equal('status' in result.value, false);
  assert.equal('priority' in result.value, false);
  assert.equal('assigneeId' in result.value, false);
  assert.equal('tags' in result.value, false);
  assert.equal('userId' in result.value, false);
});

test('validateSupportIntake rejects out-of-range and malformed fields', () => {
  const base = { subject: 'Help me', message: 'Hello', email: 'a@b.co' };
  const cases = [
    [{ ...base, subject: 'ab' }, 'subject'],
    [{ ...base, subject: 'a'.repeat(201) }, 'subject'],
    [{ ...base, message: '   ' }, 'message'],
    [{ ...base, message: 'a'.repeat(50001) }, 'message'],
    [{ ...base, category: 'billing' }, 'category'],
    [{ ...base, name: 'a'.repeat(151) }, 'name'],
    [{ ...base, phone: '12' }, 'phone'],
    [{ ...base, phone: '1'.repeat(41) }, 'phone'],
    [{ ...base, email: 'nope' }, 'email'],
  ];

  for (const [input, field] of cases) {
    const result = validateSupportIntake(input);
    assert.equal(result.valid, false, field);
    assert.ok(result.errors[field], `expected an error for ${field}`);
  }

  const longEmail = validateSupportIntake({
    ...base,
    email: `${'a'.repeat(250)}@b.co`,
  });
  assert.ok(longEmail.errors.email);
});

test('validateSupportReply requires a trimmed 1–50000 character body field', () => {
  assert.deepEqual(validateSupportReply({ body: '  Any update?  ' }).value, {
    body: 'Any update?',
  });
  assert.equal(validateSupportReply({ body: '   ' }).valid, false);
  assert.equal(validateSupportReply({ message: 'Hello' }).valid, false);
  assert.equal(validateSupportReply({ body: 'a'.repeat(50001) }).valid, false);
  assert.equal(validateSupportReply({ body: 'a'.repeat(50000) }).valid, true);
});

test('parseSupportAccessTokenHeader accepts a bounded opaque header value', () => {
  assert.deepEqual(parseSupportAccessTokenHeader(undefined), {
    present: false,
    token: null,
    valid: true,
  });
  assert.deepEqual(parseSupportAccessTokenHeader('  guest-token  '), {
    present: true,
    token: 'guest-token',
    valid: true,
  });
  assert.deepEqual(parseSupportAccessTokenHeader(['guest-token']), {
    present: true,
    token: 'guest-token',
    valid: true,
  });

  assert.equal(
    parseSupportAccessTokenHeader('x'.repeat(SUPPORT_ACCESS_TOKEN_MAX_LENGTH))
      .valid,
    true
  );
  assert.equal(
    parseSupportAccessTokenHeader('x'.repeat(SUPPORT_ACCESS_TOKEN_MAX_LENGTH + 1))
      .valid,
    false
  );
  assert.equal(parseSupportAccessTokenHeader('   ').valid, false);
  assert.equal(parseSupportAccessTokenHeader('bad\ntoken').valid, false);
  assert.equal(parseSupportAccessTokenHeader(42).valid, false);
  assert.equal(parseSupportAccessTokenHeader(['a', 'b']).valid, false);
});

test('readSupportTokenFromHash decodes only the token fragment', () => {
  assert.equal(readSupportTokenFromHash('#token=abc%2Fdef'), 'abc/def');
  assert.equal(readSupportTokenFromHash('#foo=1&token=guest-token'), 'guest-token');
  assert.equal(readSupportTokenFromHash('?token=query-token'), null);
  assert.equal(readSupportTokenFromHash('token=no-hash'), null);
  assert.equal(readSupportTokenFromHash('#token='), null);
  assert.equal(readSupportTokenFromHash('#token=' + 'x'.repeat(257)), null);
  assert.equal(readSupportTokenFromHash(''), null);
  assert.equal(readSupportTokenFromHash(null), null);
});

test('guest token storage keeps a token for its expiry window', () => {
  const storage = memoryStorage();
  const expiresAt = new Date(NOW + 5 * DAY_MS).toISOString();

  assert.equal(
    saveSupportAccessToken(storage, TICKET_ID, {
      accessToken: 'guest-token',
      accessTokenExpiresAt: expiresAt,
    }, NOW),
    true
  );
  assert.equal(loadSupportAccessToken(storage, TICKET_ID, NOW + DAY_MS), 'guest-token');
  assert.equal(loadSupportAccessToken(storage, OTHER_TICKET_ID, NOW), null);
  assert.equal(loadSupportAccessToken(storage, TICKET_ID, NOW + 6 * DAY_MS), null);
});

test('guest token storage caps expiry at 30 days and defaults when missing', () => {
  const storage = memoryStorage();
  const tooFar = new Date(NOW + 90 * DAY_MS).toISOString();
  saveSupportAccessToken(storage, TICKET_ID, {
    accessToken: 'guest-token',
    accessTokenExpiresAt: tooFar,
  }, NOW);

  let stored = JSON.parse(storage.getItem(SUPPORT_TOKEN_STORAGE_KEY));
  assert.equal(stored[TICKET_ID].expiresAt, NOW + SUPPORT_TOKEN_TTL_MS);

  saveSupportAccessToken(storage, OTHER_TICKET_ID, { accessToken: 'another-token' }, NOW);
  stored = JSON.parse(storage.getItem(SUPPORT_TOKEN_STORAGE_KEY));
  assert.equal(stored[OTHER_TICKET_ID].expiresAt, NOW + SUPPORT_TOKEN_TTL_MS);

  const past = new Date(NOW - DAY_MS).toISOString();
  assert.equal(
    saveSupportAccessToken(storage, TICKET_ID, {
      accessToken: 'expired-token',
      accessTokenExpiresAt: past,
    }, NOW),
    false
  );
  assert.equal(loadSupportAccessToken(storage, TICKET_ID, NOW), 'guest-token');
});

test('guest token storage refuses bad input and survives unavailable storage', () => {
  const storage = memoryStorage();
  assert.equal(saveSupportAccessToken(null, TICKET_ID, { accessToken: 'token' }, NOW), false);
  assert.equal(saveSupportAccessToken(storage, 'not-an-id', { accessToken: 'token' }, NOW), false);
  assert.equal(saveSupportAccessToken(storage, TICKET_ID, { accessToken: '' }, NOW), false);
  assert.equal(
    saveSupportAccessToken(storage, TICKET_ID, { accessToken: 'x'.repeat(257) }, NOW),
    false
  );

  const broken = memoryStorage({ [SUPPORT_TOKEN_STORAGE_KEY]: '{not json' });
  assert.equal(loadSupportAccessToken(broken, TICKET_ID, NOW), null);
  assert.equal(
    saveSupportAccessToken(broken, TICKET_ID, { accessToken: 'token' }, NOW),
    true
  );

  const blocked = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  };
  assert.equal(loadSupportAccessToken(blocked, TICKET_ID, NOW), null);
  assert.equal(
    saveSupportAccessToken(blocked, TICKET_ID, { accessToken: 'token' }, NOW),
    false
  );
  assert.doesNotThrow(() => forgetSupportAccessToken(blocked, TICKET_ID, NOW));
});

test('forgetSupportAccessToken removes only the requested ticket', () => {
  const storage = memoryStorage();
  saveSupportAccessToken(storage, TICKET_ID, { accessToken: 'one' }, NOW);
  saveSupportAccessToken(storage, OTHER_TICKET_ID, { accessToken: 'two' }, NOW);

  forgetSupportAccessToken(storage, TICKET_ID, NOW);
  assert.equal(loadSupportAccessToken(storage, TICKET_ID, NOW), null);
  assert.equal(loadSupportAccessToken(storage, OTHER_TICKET_ID, NOW), 'two');

  forgetSupportAccessToken(storage, OTHER_TICKET_ID, NOW);
  assert.equal(storage.size(), 0);
});

test('supportErrorDetails maps not-found, closed and rate-limit errors', () => {
  const notFound = supportErrorDetails({
    status: 404,
    errorCode: 'SUPPORT_TICKET_NOT_FOUND',
    message: 'Support ticket not found',
  });
  assert.equal(notFound.kind, 'not-found');
  assert.match(notFound.message, /expired|not found/i);

  const closed = supportErrorDetails({
    status: 409,
    errorCode: 'SUPPORT_TICKET_CLOSED',
    message: 'This support ticket is closed',
  });
  assert.equal(closed.kind, 'closed');
  assert.equal(closed.errorCode, 'SUPPORT_TICKET_CLOSED');

  const limited = supportErrorDetails({
    status: 429,
    errorCode: 'RATE_LIMITED',
  });
  assert.equal(limited.kind, 'rate-limited');
  assert.equal(limited.errorCode, 'SUPPORT_RATE_LIMITED');
  assert.match(limited.message, /try again/i);

  const unauthorized = supportErrorDetails({ status: 401 });
  assert.equal(unauthorized.kind, 'unauthorized');

  const validation = supportErrorDetails({
    status: 400,
    message: 'Subject must be at least 3 characters.',
  });
  assert.equal(validation.kind, 'validation');
  assert.equal(validation.message, 'Subject must be at least 3 characters.');

  const other = supportErrorDetails({ status: 502 });
  assert.equal(other.kind, 'error');
  assert.ok(other.message.length > 0);
});

test('support labels and date formatting fall back safely', () => {
  assert.equal(supportCategoryLabel('booking'), 'Booking');
  assert.equal(supportCategoryLabel('unknown'), 'Other');
  assert.equal(supportStatusLabel('pending'), 'Pending');
  assert.equal(supportStatusLabel('unknown'), 'Support ticket');
  assert.equal(formatSupportDate('2026-12-20T10:30:00.000Z'), '20 Dec 2026, 10:30 UTC');
  assert.equal(formatSupportDate('not-a-date'), '');
  assert.equal(formatSupportDate(null), '');
});

test('the sitemap lists the public support page but robots keeps ticket pages out', () => {
  const xml = buildSitemap({ siteUrl: 'https://example.com', attractions: [], tours: [] });
  assert.ok(xml.includes('<loc>https://example.com/support</loc>'));
  assert.ok(!xml.includes('/support/tickets/'));

  const robots = buildRobots({ siteUrl: 'https://example.com' });
  assert.ok(robots.includes('Disallow: /support/tickets/'));
  assert.ok(robots.includes('Allow: /'));
});
