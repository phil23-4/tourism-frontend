// Helpers for the admin security policy screen. The API owns enforcement and
// versioning; these helpers mirror its validation bounds and convert between
// the policy shape and form values.

import { isRoleKey } from './users.js';

export const SECURITY_POLICY_LIMITS = Object.freeze({
  challengeExpiryMinutes: [1, 30],
  maxAttempts: [1, 10],
  accessTokenMinutes: [5, 720],
  refreshTokenDays: [1, 365],
  idleTimeoutMinutes: [0, 10080],
  maxActiveSessions: [0, 100],
  retentionDays: [1, 3650],
});

export const SECURITY_SECTION_LABELS = Object.freeze({
  mfa: 'MFA requirements and challenge settings',
  adminIpAllowlist: 'Admin IP allowlist',
  session: 'Session policy',
  audit: 'Audit retention',
});

function integer(value, fallback) {
  const number = Number(value);
  return Number.isInteger(number) ? number : fallback;
}

function stringList(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => typeof entry === 'string' && entry.trim()).map((entry) => entry.trim());
}

export function normalizeSecurityPolicy(policy) {
  const value = policy && typeof policy === 'object' ? policy : {};
  const mfa = value.mfa && typeof value.mfa === 'object' ? value.mfa : {};
  const allowlist =
    value.adminIpAllowlist && typeof value.adminIpAllowlist === 'object'
      ? value.adminIpAllowlist
      : {};
  const session = value.session && typeof value.session === 'object' ? value.session : {};
  const audit = value.audit && typeof value.audit === 'object' ? value.audit : {};

  return {
    id: value.id || null,
    mfa: {
      requiredRoles: stringList(mfa.requiredRoles),
      challengeExpiryMinutes: integer(mfa.challengeExpiryMinutes, 5),
      maxAttempts: integer(mfa.maxAttempts, 5),
    },
    adminIpAllowlist: {
      enabled: allowlist.enabled === true,
      cidrs: stringList(allowlist.cidrs),
      roles: stringList(allowlist.roles),
    },
    session: {
      accessTokenMinutes: integer(session.accessTokenMinutes, 15),
      refreshTokenDays: integer(session.refreshTokenDays, 7),
      idleTimeoutMinutes: integer(session.idleTimeoutMinutes, 0),
      maxActiveSessions: integer(session.maxActiveSessions, 0),
    },
    audit: {
      retentionDays: integer(audit.retentionDays, 30),
    },
    version: Math.max(0, integer(value.version, 0)),
    updatedAt: value.updatedAt || null,
    updatedBy: value.updatedBy || null,
    staticAdminIpCidrs: stringList(value.staticAdminIpCidrs),
  };
}

export function toSecurityPolicyForm(policy) {
  const normalized = normalizeSecurityPolicy(policy);

  return {
    mfa: {
      requiredRoles: [...normalized.mfa.requiredRoles],
      challengeExpiryMinutes: String(normalized.mfa.challengeExpiryMinutes),
      maxAttempts: String(normalized.mfa.maxAttempts),
    },
    adminIpAllowlist: {
      enabled: normalized.adminIpAllowlist.enabled,
      cidrsText: normalized.adminIpAllowlist.cidrs.join('\n'),
      roles: [...normalized.adminIpAllowlist.roles],
    },
    session: {
      accessTokenMinutes: String(normalized.session.accessTokenMinutes),
      refreshTokenDays: String(normalized.session.refreshTokenDays),
      idleTimeoutMinutes: String(normalized.session.idleTimeoutMinutes),
      maxActiveSessions: String(normalized.session.maxActiveSessions),
    },
    audit: {
      retentionDays: String(normalized.audit.retentionDays),
    },
  };
}

export function parseCidrLines(text) {
  if (typeof text !== 'string') return [];
  const entries = text
    .split(/[\n,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);

  return [...new Set(entries)];
}

function isIPv4(value) {
  if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(value)) return false;
  return value
    .split('.')
    .every((part) => Number(part) >= 0 && Number(part) <= 255);
}

function isIPv6(value) {
  let address = value.toLowerCase();
  if (!address || address.length > 64) return false;

  if (address.includes('.')) {
    const lastColon = address.lastIndexOf(':');
    if (lastColon < 0) return false;
    const octets = address
      .slice(lastColon + 1)
      .split('.')
      .map(Number);
    if (
      octets.length !== 4 ||
      octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
    ) {
      return false;
    }
    address = `${address.slice(0, lastColon + 1)}${(
      (octets[0] << 8) |
      octets[1]
    ).toString(16)}:${((octets[2] << 8) | octets[3]).toString(16)}`;
  }

  const halves = address.split('::');
  if (halves.length > 2) return false;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves[1] ? halves[1].split(':') : [];
  const missing = 8 - left.length - right.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return false;
  const groups = [...left, ...Array(missing).fill('0'), ...right];
  return groups.length === 8 && groups.every((group) => /^[0-9a-f]{1,4}$/.test(group));
}

export function isValidCidr(value) {
  const raw = typeof value === 'string' ? value.trim() : '';

  if (!raw || raw.length > 64) return false;

  const parts = raw.split('/');

  if (parts.length > 2) return false;

  const address = parts[0];
  const version4 = isIPv4(address);
  const version6 = !version4 && isIPv6(address);

  if (!version4 && !version6) return false;
  if (parts.length === 1) return true;

  const prefixText = parts[1];

  if (!/^\d{1,3}$/.test(prefixText)) return false;

  const prefix = Number(prefixText);
  const bits = version4 ? 32 : 128;

  return prefix >= 0 && prefix <= bits;
}

function parseIntegerField(value, [min, max], label, errors, key) {
  const text =
    value === undefined || value === null ? '' : String(value).trim();

  if (!/^-?\d+$/.test(text)) {
    errors[key] = `${label} must be a whole number`;
    return null;
  }

  const number = Number(text);

  if (!Number.isInteger(number) || number < min || number > max) {
    errors[key] = `${label} must be between ${min} and ${max}`;
    return null;
  }

  return number;
}

function roleList(value) {
  if (!Array.isArray(value)) return null;
  const entries = value.filter((entry) => typeof entry === 'string');
  if (entries.length !== value.length) return null;
  for (const entry of entries) {
    if (!isRoleKey(entry)) return null;
  }
  return [...new Set(entries)];
}

export function validateSecurityPolicyForm(draft, { roles, policy } = {}) {
  const errors = {};
  const value = {
    mfa: {},
    adminIpAllowlist: {},
    session: {},
    audit: {},
  };
  const source = draft && typeof draft === 'object' ? draft : {};
  const knownRoles = Array.isArray(roles)
    ? new Set(roles.map((role) => role?.key).filter(Boolean))
    : null;
  const normalizedPolicy = normalizeSecurityPolicy(policy);

  const requiredRoles = roleList(source.mfa?.requiredRoles);
  if (!requiredRoles) {
    errors['mfa.requiredRoles'] = 'Choose valid roles for required MFA';
  } else if (knownRoles && requiredRoles.some((role) => !knownRoles.has(role))) {
    errors['mfa.requiredRoles'] = 'Choose roles from the role catalogue';
  } else {
    value.mfa.requiredRoles = requiredRoles;
  }

  value.mfa.challengeExpiryMinutes = parseIntegerField(
    source.mfa?.challengeExpiryMinutes,
    SECURITY_POLICY_LIMITS.challengeExpiryMinutes,
    'Challenge expiry minutes',
    errors,
    'mfa.challengeExpiryMinutes'
  );
  value.mfa.maxAttempts = parseIntegerField(
    source.mfa?.maxAttempts,
    SECURITY_POLICY_LIMITS.maxAttempts,
    'Maximum challenge attempts',
    errors,
    'mfa.maxAttempts'
  );

  value.adminIpAllowlist.enabled = source.adminIpAllowlist?.enabled === true;
  const cidrs = parseCidrLines(source.adminIpAllowlist?.cidrsText);
  const invalidCidr = cidrs.find((cidr) => !isValidCidr(cidr));
  if (invalidCidr) {
    errors['adminIpAllowlist.cidrs'] = `“${invalidCidr}” is not a valid IP address or CIDR range`;
  } else if (
    value.adminIpAllowlist.enabled &&
    cidrs.length === 0 &&
    normalizedPolicy.staticAdminIpCidrs.length === 0
  ) {
    errors['adminIpAllowlist.cidrs'] =
      'Add at least one CIDR range before enabling the IP allowlist';
  } else {
    value.adminIpAllowlist.cidrs = cidrs;
  }

  const allowlistRoles = roleList(source.adminIpAllowlist?.roles);
  if (!allowlistRoles) {
    errors['adminIpAllowlist.roles'] = 'Choose valid roles for the IP allowlist';
  } else if (knownRoles && allowlistRoles.some((role) => !knownRoles.has(role))) {
    errors['adminIpAllowlist.roles'] = 'Choose roles from the role catalogue';
  } else if (value.adminIpAllowlist.enabled && allowlistRoles.length === 0) {
    errors['adminIpAllowlist.roles'] =
      'Choose at least one protected role before enabling the IP allowlist';
  } else {
    value.adminIpAllowlist.roles = allowlistRoles;
  }

  value.session.accessTokenMinutes = parseIntegerField(
    source.session?.accessTokenMinutes,
    SECURITY_POLICY_LIMITS.accessTokenMinutes,
    'Access token minutes',
    errors,
    'session.accessTokenMinutes'
  );
  value.session.refreshTokenDays = parseIntegerField(
    source.session?.refreshTokenDays,
    SECURITY_POLICY_LIMITS.refreshTokenDays,
    'Refresh token days',
    errors,
    'session.refreshTokenDays'
  );
  value.session.idleTimeoutMinutes = parseIntegerField(
    source.session?.idleTimeoutMinutes,
    SECURITY_POLICY_LIMITS.idleTimeoutMinutes,
    'Idle timeout minutes',
    errors,
    'session.idleTimeoutMinutes'
  );
  value.session.maxActiveSessions = parseIntegerField(
    source.session?.maxActiveSessions,
    SECURITY_POLICY_LIMITS.maxActiveSessions,
    'Maximum active sessions',
    errors,
    'session.maxActiveSessions'
  );
  value.audit.retentionDays = parseIntegerField(
    source.audit?.retentionDays,
    SECURITY_POLICY_LIMITS.retentionDays,
    'Audit retention days',
    errors,
    'audit.retentionDays'
  );

  return { valid: Object.keys(errors).length === 0, errors, value };
}

function sameSet(left, right) {
  const a = [...(left || [])].sort();
  const b = [...(right || [])].sort();
  return a.length === b.length && a.every((entry, index) => entry === b[index]);
}

export function buildSecurityPolicyUpdate(currentPolicy, value) {
  const current = normalizeSecurityPolicy(currentPolicy);
  const update = {};

  if (
    !sameSet(current.mfa.requiredRoles, value.mfa.requiredRoles) ||
    current.mfa.challengeExpiryMinutes !== value.mfa.challengeExpiryMinutes ||
    current.mfa.maxAttempts !== value.mfa.maxAttempts
  ) {
    update.mfa = {
      requiredRoles: value.mfa.requiredRoles,
      challengeExpiryMinutes: value.mfa.challengeExpiryMinutes,
      maxAttempts: value.mfa.maxAttempts,
    };
  }

  if (
    current.adminIpAllowlist.enabled !== value.adminIpAllowlist.enabled ||
    !sameSet(current.adminIpAllowlist.cidrs, value.adminIpAllowlist.cidrs) ||
    !sameSet(current.adminIpAllowlist.roles, value.adminIpAllowlist.roles)
  ) {
    update.adminIpAllowlist = {
      enabled: value.adminIpAllowlist.enabled,
      cidrs: value.adminIpAllowlist.cidrs,
      roles: value.adminIpAllowlist.roles,
    };
  }

  if (
    current.session.accessTokenMinutes !== value.session.accessTokenMinutes ||
    current.session.refreshTokenDays !== value.session.refreshTokenDays ||
    current.session.idleTimeoutMinutes !== value.session.idleTimeoutMinutes ||
    current.session.maxActiveSessions !== value.session.maxActiveSessions
  ) {
    update.session = { ...value.session };
  }

  if (current.audit.retentionDays !== value.audit.retentionDays) {
    update.audit = { retentionDays: value.audit.retentionDays };
  }

  return update;
}

export function validateSecurityPolicyUpdate(input = {}) {
  const errors = {};
  const value = {};
  const raw = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const allowedSections = Object.keys(SECURITY_SECTION_LABELS);
  const keys = Object.keys(raw);

  if (
    keys.length === 0 ||
    keys.some((key) => !allowedSections.includes(key))
  ) {
    return {
      valid: false,
      errors: { form: 'Choose at least one security policy section to update' },
      value,
    };
  }

  if (raw.mfa !== undefined) {
    if (!raw.mfa || typeof raw.mfa !== 'object' || Array.isArray(raw.mfa)) {
      errors['mfa.requiredRoles'] = 'Invalid MFA policy';
    } else {
      const mfa = {};
      if (raw.mfa.requiredRoles !== undefined) {
        const roles = roleList(raw.mfa.requiredRoles);
        if (!roles) errors['mfa.requiredRoles'] = 'Choose valid roles for required MFA';
        else mfa.requiredRoles = roles;
      }
      if (raw.mfa.challengeExpiryMinutes !== undefined) {
        const seconds = parseIntegerField(
          raw.mfa.challengeExpiryMinutes,
          SECURITY_POLICY_LIMITS.challengeExpiryMinutes,
          'Challenge expiry minutes',
          errors,
          'mfa.challengeExpiryMinutes'
        );
        if (seconds !== null) mfa.challengeExpiryMinutes = seconds;
      }
      if (raw.mfa.maxAttempts !== undefined) {
        const attempts = parseIntegerField(
          raw.mfa.maxAttempts,
          SECURITY_POLICY_LIMITS.maxAttempts,
          'Maximum challenge attempts',
          errors,
          'mfa.maxAttempts'
        );
        if (attempts !== null) mfa.maxAttempts = attempts;
      }
      if (Object.keys(mfa).length) value.mfa = mfa;
    }
  }

  if (raw.adminIpAllowlist !== undefined) {
    if (
      !raw.adminIpAllowlist ||
      typeof raw.adminIpAllowlist !== 'object' ||
      Array.isArray(raw.adminIpAllowlist)
    ) {
      errors['adminIpAllowlist.cidrs'] = 'Invalid IP allowlist policy';
    } else {
      const allowlist = {};
      if (raw.adminIpAllowlist.enabled !== undefined) {
        if (typeof raw.adminIpAllowlist.enabled !== 'boolean') {
          errors['adminIpAllowlist.enabled'] = 'Choose whether the allowlist is enabled';
        } else {
          allowlist.enabled = raw.adminIpAllowlist.enabled;
        }
      }
      if (raw.adminIpAllowlist.cidrs !== undefined) {
        if (!Array.isArray(raw.adminIpAllowlist.cidrs)) {
          errors['adminIpAllowlist.cidrs'] = 'Enter one CIDR range per line';
        } else {
          const cidrs = [...new Set(raw.adminIpAllowlist.cidrs.map((entry) => String(entry || '').trim()).filter(Boolean))];
          const invalid = cidrs.find((cidr) => !isValidCidr(cidr));
          if (invalid) {
            errors['adminIpAllowlist.cidrs'] = `“${invalid}” is not a valid IP address or CIDR range`;
          } else {
            allowlist.cidrs = cidrs;
          }
        }
      }
      if (raw.adminIpAllowlist.roles !== undefined) {
        const roles = roleList(raw.adminIpAllowlist.roles);
        if (!roles) errors['adminIpAllowlist.roles'] = 'Choose valid roles for the IP allowlist';
        else allowlist.roles = roles;
      }
      if (Object.keys(allowlist).length) value.adminIpAllowlist = allowlist;
    }
  }

  if (raw.session !== undefined) {
    if (!raw.session || typeof raw.session !== 'object' || Array.isArray(raw.session)) {
      errors['session.accessTokenMinutes'] = 'Invalid session policy';
    } else {
      const session = {};
      const fields = [
        ['accessTokenMinutes', 'Access token minutes'],
        ['refreshTokenDays', 'Refresh token days'],
        ['idleTimeoutMinutes', 'Idle timeout minutes'],
        ['maxActiveSessions', 'Maximum active sessions'],
      ];
      for (const [field, label] of fields) {
        if (raw.session[field] === undefined) continue;
        const parsed = parseIntegerField(
          raw.session[field],
          SECURITY_POLICY_LIMITS[field],
          label,
          errors,
          `session.${field}`
        );
        if (parsed !== null) session[field] = parsed;
      }
      if (Object.keys(session).length) value.session = session;
    }
  }

  if (raw.audit !== undefined) {
    if (!raw.audit || typeof raw.audit !== 'object' || Array.isArray(raw.audit)) {
      errors['audit.retentionDays'] = 'Invalid audit retention policy';
    } else if (raw.audit.retentionDays !== undefined) {
      const days = parseIntegerField(
        raw.audit.retentionDays,
        SECURITY_POLICY_LIMITS.retentionDays,
        'Audit retention days',
        errors,
        'audit.retentionDays'
      );
      if (days !== null) value.audit = { retentionDays: days };
    }
  }

  if (Object.keys(value).length === 0) {
    errors.form = errors.form || 'Choose at least one security policy value to update';
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}
