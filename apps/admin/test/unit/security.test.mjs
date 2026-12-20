import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildSecurityPolicyUpdate,
  isValidCidr,
  normalizeSecurityPolicy,
  parseCidrLines,
  toSecurityPolicyForm,
  validateSecurityPolicyForm,
  validateSecurityPolicyUpdate,
} from '../../lib/security.js';

const ROLES = [
  { key: 'admin', name: 'Administrator' },
  { key: 'support', name: 'Support agent' },
];

const POLICY = {
  id: 'policy-1',
  mfa: {
    requiredRoles: ['admin'],
    challengeExpiryMinutes: 5,
    maxAttempts: 5,
  },
  adminIpAllowlist: {
    enabled: false,
    cidrs: ['203.0.113.10'],
    roles: ['admin'],
  },
  session: {
    accessTokenMinutes: 15,
    refreshTokenDays: 7,
    idleTimeoutMinutes: 0,
    maxActiveSessions: 0,
  },
  audit: { retentionDays: 30 },
  version: 3,
  updatedAt: '2026-12-20T10:00:00.000Z',
  updatedBy: 'user-1',
  staticAdminIpCidrs: ['198.51.100.0/24'],
};

test('security policy normalization fills missing sections and copies lists', () => {
  const normalized = normalizeSecurityPolicy(POLICY);
  assert.equal(normalized.version, 3);
  assert.deepEqual(normalized.mfa.requiredRoles, ['admin']);
  assert.deepEqual(normalized.staticAdminIpCidrs, ['198.51.100.0/24']);

  const empty = normalizeSecurityPolicy(null);
  assert.equal(empty.mfa.challengeExpiryMinutes, 5);
  assert.equal(empty.session.accessTokenMinutes, 15);
  assert.equal(empty.audit.retentionDays, 30);
  assert.deepEqual(empty.mfa.requiredRoles, []);
});

test('security policy form conversion round-trips numeric fields as strings', () => {
  const form = toSecurityPolicyForm(POLICY);
  assert.equal(form.mfa.challengeExpiryMinutes, '5');
  assert.equal(form.adminIpAllowlist.cidrsText, '203.0.113.10');
  assert.deepEqual(form.adminIpAllowlist.roles, ['admin']);
  assert.equal(form.audit.retentionDays, '30');
});

test('CIDR parsing and validation handle IPv4/IPv6 and bad prefixes', () => {
  assert.deepEqual(parseCidrLines(' 10.0.0.0/8, 10.0.0.0/8\n::1 '), [
    '10.0.0.0/8',
    '::1',
  ]);

  assert.equal(isValidCidr('203.0.113.10'), true);
  assert.equal(isValidCidr('10.0.0.0/24'), true);
  assert.equal(isValidCidr('2001:db8::/32'), true);
  assert.equal(isValidCidr('::1'), true);
  assert.equal(isValidCidr('10.0.0.0/33'), false);
  assert.equal(isValidCidr('2001:db8::/129'), false);
  assert.equal(isValidCidr('not-an-ip'), false);
  assert.equal(isValidCidr('10.0.0.0/8/extra'), false);
  assert.equal(isValidCidr(''), false);
});

test('security policy form validation enforces bounds and allowlist prerequisites', () => {
  const valid = validateSecurityPolicyForm(toSecurityPolicyForm(POLICY), {
    roles: ROLES,
    policy: POLICY,
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value.adminIpAllowlist.cidrs, ['203.0.113.10']);

  const bad = toSecurityPolicyForm(POLICY);
  bad.mfa.maxAttempts = '99';
  bad.session.accessTokenMinutes = '1';
  bad.audit.retentionDays = '0';
  bad.adminIpAllowlist.cidrsText = 'bad-cidr';
  bad.mfa.requiredRoles = ['unknown'];

  const invalid = validateSecurityPolicyForm(bad, {
    roles: ROLES,
    policy: POLICY,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors['mfa.maxAttempts']);
  assert.ok(invalid.errors['session.accessTokenMinutes']);
  assert.ok(invalid.errors['audit.retentionDays']);
  assert.ok(invalid.errors['adminIpAllowlist.cidrs']);
  assert.ok(invalid.errors['mfa.requiredRoles']);

  const enabledWithoutCidrs = toSecurityPolicyForm({
    ...POLICY,
    adminIpAllowlist: { enabled: true, cidrs: [], roles: [] },
    staticAdminIpCidrs: [],
  });
  const missing = validateSecurityPolicyForm(enabledWithoutCidrs, {
    roles: ROLES,
    policy: { ...POLICY, staticAdminIpCidrs: [] },
  });
  assert.ok(missing.errors['adminIpAllowlist.cidrs']);
  assert.ok(missing.errors['adminIpAllowlist.roles']);
});

test('security policy diff sends only changed sections and ignores role order', () => {
  const value = {
    mfa: {
      requiredRoles: ['admin'],
      challengeExpiryMinutes: 5,
      maxAttempts: 5,
    },
    adminIpAllowlist: { enabled: false, cidrs: ['203.0.113.10'], roles: ['admin'] },
    session: { ...POLICY.session },
    audit: { retentionDays: 30 },
  };

  assert.deepEqual(buildSecurityPolicyUpdate(POLICY, value), {});

  const next = {
    ...value,
    mfa: { ...value.mfa, requiredRoles: ['support', 'admin'], maxAttempts: 8 },
    audit: { retentionDays: 90 },
  };
  const update = buildSecurityPolicyUpdate(POLICY, next);
  assert.deepEqual(Object.keys(update).sort(), ['audit', 'mfa']);
  assert.deepEqual(update.mfa.requiredRoles, ['support', 'admin']);
  assert.equal(update.audit.retentionDays, 90);
});

test('security policy server validation accepts partial sections and rejects bad payloads', () => {
  const partial = validateSecurityPolicyUpdate({
    mfa: { requiredRoles: ['admin'], maxAttempts: 7 },
  });
  assert.equal(partial.valid, true);
  assert.deepEqual(partial.value, {
    mfa: { requiredRoles: ['admin'], maxAttempts: 7 },
  });

  assert.equal(validateSecurityPolicyUpdate({}).valid, false);
  assert.equal(validateSecurityPolicyUpdate({ extra: true }).valid, false);
  assert.equal(
    validateSecurityPolicyUpdate({ session: { accessTokenMinutes: 1 } }).valid,
    false
  );
  assert.equal(
    validateSecurityPolicyUpdate({
      adminIpAllowlist: { cidrs: ['not-a-cidr'] },
    }).valid,
    false
  );
  assert.equal(
    validateSecurityPolicyUpdate({ mfa: { requiredRoles: ['Bad Role'] } }).valid,
    false
  );
});
