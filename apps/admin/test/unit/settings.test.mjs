import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NOTIFICATION_PREFERENCE_OPTIONS,
  normalizeNotificationPreferences,
  validateNotificationPreferencesInput,
} from '../../lib/settings.js';

test('notification preference options cover every default key', () => {
  assert.deepEqual(
    NOTIFICATION_PREFERENCE_OPTIONS.map((option) => option.key).sort(),
    Object.keys(DEFAULT_NOTIFICATION_PREFERENCES).sort()
  );
  assert.equal(NOTIFICATION_PREFERENCE_OPTIONS.length, 6);
  assert.equal(DEFAULT_NOTIFICATION_PREFERENCES.marketing, false);
});

test('normalizeNotificationPreferences fills defaults and coerces bad values', () => {
  assert.deepEqual(normalizeNotificationPreferences(null), {
    bookingUpdates: true,
    reminders: true,
    reviewRequests: true,
    sms: false,
    whatsapp: false,
    marketing: false,
  });
  assert.deepEqual(
    normalizeNotificationPreferences({
      bookingUpdates: false,
      reminders: 'yes',
      sms: true,
      extra: true,
    }),
    {
      bookingUpdates: false,
      reminders: true,
      reviewRequests: true,
      sms: true,
      whatsapp: false,
      marketing: false,
    }
  );
});

test('notification preference input validation is strict and partial-friendly', () => {
  const full = validateNotificationPreferencesInput({
    bookingUpdates: false,
    reminders: true,
    reviewRequests: false,
    sms: true,
    whatsapp: false,
    marketing: true,
  });
  assert.equal(full.valid, true);
  assert.deepEqual(full.value, {
    bookingUpdates: false,
    reminders: true,
    reviewRequests: false,
    sms: true,
    whatsapp: false,
    marketing: true,
  });

  const partial = validateNotificationPreferencesInput({ sms: true });
  assert.equal(partial.valid, true);
  assert.deepEqual(partial.value, { sms: true });

  const invalid = validateNotificationPreferencesInput({
    bookingUpdates: 'yes',
    sms: true,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.bookingUpdates);

  const empty = validateNotificationPreferencesInput({});
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.form);
  assert.equal(
    validateNotificationPreferencesInput({
      unknown: true,
    }).valid,
    false
  );
});
