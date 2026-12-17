// Server-side admin settings operations.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  normalizeNotificationPreferences,
  validateNotificationPreferencesInput,
} from './settings.js';

function validationError(errors) {
  return new AdminBffError(
    Object.values(errors || {})[0] || 'Check the request and try again.',
    400,
    'VALIDATION_ERROR',
    errors
  );
}

function preferencesFrom(data) {
  if (!data?.preferences || typeof data.preferences !== 'object') {
    throw new AdminBffError(
      'The API returned an unexpected notification preference response.',
      502
    );
  }

  return normalizeNotificationPreferences(data.preferences);
}

export async function getAdminNotificationPreferences(session) {
  const data = await callAdminApi(session, '/v1/notifications/preferences');
  return preferencesFrom(data);
}

export async function updateAdminNotificationPreferences(
  session,
  input = {}
) {
  const validation = validateNotificationPreferencesInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, '/v1/notifications/preferences', {
    method: 'PATCH',
    body: validation.value,
  });

  return preferencesFrom(data);
}
