// Server-side admin security policy operations.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  normalizeSecurityPolicy,
  validateSecurityPolicyUpdate,
} from './security.js';

function validationError(errors) {
  return new AdminBffError(
    Object.values(errors || {})[0] || 'Check the security policy and try again.',
    400,
    'VALIDATION_ERROR',
    errors
  );
}

function policyFromResponse(data) {
  const policy = data?.policy;

  if (!policy || typeof policy !== 'object') {
    throw new AdminBffError(
      'The API returned an unexpected security policy response.',
      502
    );
  }

  return normalizeSecurityPolicy(policy);
}

export async function getAdminSecurityPolicy(session) {
  const data = await callAdminApi(session, '/v1/admin/security/policy');
  return policyFromResponse(data);
}

export async function updateAdminSecurityPolicy(session, input = {}) {
  const validation = validateSecurityPolicyUpdate(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, '/v1/admin/security/policy', {
    method: 'PATCH',
    body: validation.value,
  });

  return {
    policy: policyFromResponse(data),
    retentionChanged: data?.retentionChanged === true,
  };
}
