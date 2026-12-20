import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  getAdminNotificationPreferences,
  updateAdminNotificationPreferences,
} from '../../lib/settings-server.js';

function createSession(handler) {
  const calls = [];

  return {
    calls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options);
    },
  };
}

function json(data) {
  return { ok: true, data };
}

test('notification preferences load and normalize API defaults', async () => {
  const session = createSession((path) => {
    assert.equal(path, '/v1/notifications/preferences');
    return json({
      preferences: {
        bookingUpdates: false,
        reminders: true,
        reviewRequests: true,
        sms: true,
        whatsapp: false,
      },
    });
  });

  const preferences = await getAdminNotificationPreferences(session);
  assert.deepEqual(preferences, {
    bookingUpdates: false,
    reminders: true,
    reviewRequests: true,
    sms: true,
    whatsapp: false,
    marketing: false,
  });
});

test('notification preferences update validates and forwards booleans', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/notifications/preferences');
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(options.body, {
      reminders: false,
      sms: true,
    });
    return json({
      preferences: {
        bookingUpdates: true,
        reminders: false,
        reviewRequests: true,
        sms: true,
        whatsapp: false,
      },
    });
  });

  const preferences = await updateAdminNotificationPreferences(session, {
    reminders: false,
    sms: true,
  });
  assert.equal(preferences.reminders, false);
  assert.equal(preferences.sms, true);
});

test('notification preference operations reject bad input and responses', async () => {
  const invalid = createSession(() => json({}));
  await assert.rejects(
    () =>
      updateAdminNotificationPreferences(invalid, {
        sms: 'yes',
      }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);

  const malformed = createSession(() =>
    json({ preferences: null })
  );
  await assert.rejects(
    () => getAdminNotificationPreferences(malformed),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});
