import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CONTACT_LIMITS,
  escapeHtml,
  isHoneypotFilled,
  isValidEmail,
  stripHeaderBreaks,
  validateContactInput,
} from '../../lib/validation.js';

const validInput = {
  name: '  Tendai Moyo  ',
  email: '  Tendai@Example.COM ',
  subject: '  Safari question  ',
  message: '  We would like to book a safari for four people next month.  ',
};

test('validateContactInput normalises valid input', () => {
  const { valid, errors, value } = validateContactInput(validInput);

  assert.equal(valid, true);
  assert.deepEqual(errors, {});
  assert.equal(value.name, 'Tendai Moyo');
  assert.equal(value.email, 'tendai@example.com');
  assert.equal(value.subject, 'Safari question');
  assert.match(value.message, /^We would like/);
});

test('validateContactInput requires every field', () => {
  const { valid, errors } = validateContactInput({});

  assert.equal(valid, false);
  assert.deepEqual(Object.keys(errors).sort(), ['email', 'message', 'name', 'subject']);
});

test('validateContactInput rejects invalid emails', () => {
  for (const email of ['nope', 'a@b', 'a @b.com', 'a@b..com', 'a@.com']) {
    assert.equal(isValidEmail(email), false, `${email} should be invalid`);
  }

  assert.equal(isValidEmail('tendai@example.co.zw'), true);
});

test('validateContactInput enforces length limits', () => {
  const { valid, errors } = validateContactInput({
    ...validInput,
    name: 'a'.repeat(CONTACT_LIMITS.name + 1),
    subject: 'b'.repeat(CONTACT_LIMITS.subject + 1),
    message: 'c'.repeat(CONTACT_LIMITS.message + 1),
  });

  assert.equal(valid, false);
  assert.match(errors.name, /characters or fewer/);
  assert.match(errors.subject, /characters or fewer/);
  assert.match(errors.message, /characters or fewer/);
});

test('validateContactInput rejects a too-short message', () => {
  const { valid, errors } = validateContactInput({ ...validInput, message: 'short' });

  assert.equal(valid, false);
  assert.match(errors.message, /at least 10 characters/);
});

test('stripHeaderBreaks prevents header injection', () => {
  assert.equal(
    stripHeaderBreaks('Hello\r\nBcc: victim@example.com'),
    'Hello Bcc: victim@example.com'
  );
  assert.equal(stripHeaderBreaks('A\n\nB'), 'A B');
});

test('escapeHtml neutralises markup', () => {
  assert.equal(
    escapeHtml('<script>alert("x")</script>'),
    '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
  );
  assert.equal(escapeHtml("it's & <ok>"), 'it&#39;s &amp; &lt;ok&gt;');
});

test('isHoneypotFilled detects filled hidden fields', () => {
  assert.equal(isHoneypotFilled({}), false);
  assert.equal(isHoneypotFilled({ company: '   ' }), false);
  assert.equal(isHoneypotFilled({ company: 'Spam Ltd' }), true);
  assert.equal(isHoneypotFilled({ website: 'https://spam.example' }), true);
});
