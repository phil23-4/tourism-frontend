// Notification preferences are stored on the user record but exposed only via
// /v1/notifications/preferences. Keep the accepted keys in one place so the
// form and the BFF reject typos instead of silently dropping them.

export const NOTIFICATION_KEYS = Object.freeze([
  'bookingUpdates',
  'reminders',
  'reviewRequests',
  'sms',
  'whatsapp',
  'marketing',
]);

export function validateNotificationPreferences(input = {}) {
  const errors = {};
  const value = {};

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      valid: false,
      errors: { form: 'Invalid notification preferences' },
      value,
    };
  }

  for (const key of NOTIFICATION_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(input, key)) continue;

    if (typeof input[key] !== 'boolean') {
      errors[key] = 'Choose whether to receive these notifications';
    } else {
      value[key] = input[key];
    }
  }

  const unknown = Object.keys(input).filter((key) => !NOTIFICATION_KEYS.includes(key));

  if (unknown.length > 0) {
    errors.form = 'One or more notification preferences are not recognised';
  }

  if (Object.keys(value).length === 0 && Object.keys(errors).length === 0) {
    errors.form = 'Nothing to update';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}
