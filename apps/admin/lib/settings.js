// Admin settings helpers shared by the BFF and browser UI.

export const DEFAULT_NOTIFICATION_PREFERENCES = Object.freeze({
  bookingUpdates: true,
  reminders: true,
  reviewRequests: true,
  sms: false,
  whatsapp: false,
  marketing: false,
});

export const NOTIFICATION_PREFERENCE_OPTIONS = Object.freeze([
  {
    key: 'bookingUpdates',
    label: 'Booking updates',
    description:
      'Booking received, confirmed, cancelled and refunded emails.',
  },
  {
    key: 'reminders',
    label: 'Departure reminders',
    description: 'A reminder before an upcoming tour departure.',
  },
  {
    key: 'reviewRequests',
    label: 'Review requests',
    description: 'An invitation to review a tour after your trip.',
  },
  {
    key: 'sms',
    label: 'SMS notifications',
    description:
      'Opt in to text messages. Requires a mobile number on your profile.',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp notifications',
    description:
      'Opt in to WhatsApp messages. Requires a mobile number on your profile.',
  },
  {
    key: 'marketing',
    label: 'Announcements and offers',
    description:
      'Controlled announcements and travel offers. Required for announcement emails and off unless you opt in.',
  },
]);

const NOTIFICATION_PREFERENCE_KEYS = NOTIFICATION_PREFERENCE_OPTIONS.map(
  (option) => option.key
);

export function normalizeNotificationPreferences(value) {
  const preferences = value && typeof value === 'object' ? value : {};
  const normalized = {};

  for (const key of NOTIFICATION_PREFERENCE_KEYS) {
    normalized[key] =
      typeof preferences[key] === 'boolean'
        ? preferences[key]
        : DEFAULT_NOTIFICATION_PREFERENCES[key];
  }

  return normalized;
}

export function validateNotificationPreferencesInput(input = {}) {
  const errors = {};
  const value = {};
  const raw = input && typeof input === 'object' ? input : {};
  let selected = 0;

  for (const key of NOTIFICATION_PREFERENCE_KEYS) {
    const preference = raw[key];

    if (preference === undefined || preference === null) continue;

    if (typeof preference !== 'boolean') {
      errors[key] = 'Choose on or off';
    } else {
      value[key] = preference;
      selected += 1;
    }
  }

  if (selected === 0 && Object.keys(errors).length === 0) {
    errors.form = 'Choose at least one notification preference';
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}
