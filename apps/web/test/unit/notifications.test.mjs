import test from 'node:test';
import assert from 'node:assert/strict';

import { validateNotificationPreferences } from '../../lib/notifications.js';

test('validateNotificationPreferences accepts known boolean preferences', () => {
  const result = validateNotificationPreferences({
    reminders: false,
    sms: true,
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, { reminders: false, sms: true });

  const marketing = validateNotificationPreferences({ marketing: true });
  assert.equal(marketing.valid, true);
  assert.deepEqual(marketing.value, { marketing: true });
});

test('validateNotificationPreferences rejects unknown and non-boolean values', () => {
  const unknown = validateNotificationPreferences({ digest: true });
  assert.equal(unknown.valid, false);
  assert.match(unknown.errors.form, /not recognised/);

  const invalid = validateNotificationPreferences({ reminders: 'yes' });
  assert.equal(invalid.valid, false);
  assert.match(invalid.errors.reminders, /whether/);
});

test('validateNotificationPreferences requires at least one change', () => {
  const result = validateNotificationPreferences({});
  assert.equal(result.valid, false);
  assert.match(result.errors.form, /Nothing to update/);
});
