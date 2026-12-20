import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  getAdminSecurityPolicy,
  updateAdminSecurityPolicy,
} from '../../lib/security-server.js';

const POLICY = {
  id: 'policy-1',
  mfa: {
    requiredRoles: ['admin'],
    challengeExpiryMinutes: 5,
    maxAttempts: 5,
  },
  adminIpAllowlist: { enabled: false, cidrs: [], roles: ['admin'] },
  session: {
    accessTokenMinutes: 15,
    refreshTokenDays: 7,
    idleTimeoutMinutes: 0,
    maxActiveSessions: 0,
  },
  audit: { retentionDays: 30 },
  version: 2,
  staticAdminIpCidrs: [],
};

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

test('getAdminSecurityPolicy reads and normalizes the policy', async () => {
  const session = createSession((path) => {
    assert.equal(path, '/v1/admin/security/policy');
    return json({ policy: POLICY });
  });

  const policy = await getAdminSecurityPolicy(session);
  assert.equal(policy.version, 2);
  assert.equal(policy.mfa.requiredRoles[0], 'admin');

  const malformed = createSession(() => json({ policy: null }));
  await assert.rejects(
    () => getAdminSecurityPolicy(malformed),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('updateAdminSecurityPolicy validates and forwards changes', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/security/policy');
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(options.body, { audit: { retentionDays: 90 } });
    return json({
      policy: { ...POLICY, audit: { retentionDays: 90 }, version: 3 },
      retentionChanged: true,
    });
  });

  const result = await updateAdminSecurityPolicy(session, {
    audit: { retentionDays: 90 },
  });
  assert.equal(result.policy.version, 3);
  assert.equal(result.policy.audit.retentionDays, 90);
  assert.equal(result.retentionChanged, true);

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => updateAdminSecurityPolicy(invalid, { audit: { retentionDays: 0 } }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});
