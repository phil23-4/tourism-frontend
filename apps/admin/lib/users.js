// People administration helpers shared by the admin BFF and browser UI.
//
// The API owns account creation, role rules, session storage and soft-delete
// cascades. These helpers mirror its input rules and present user/profile/
// session data consistently across the people screens.

export const USER_ROLES = Object.freeze([
  'user',
  'guide',
  'leadGuide',
  'admin',
]);

export const USER_ROLE_LABELS = Object.freeze({
  user: 'Traveller',
  guide: 'Guide',
  leadGuide: 'Lead guide',
  admin: 'Administrator',
});

export const USER_ROLE_DESCRIPTIONS = Object.freeze({
  user: 'Traveller account with bookings and reviews',
  guide: 'Can create tours and reviews',
  leadGuide: 'Guide plus guide-management rights',
  admin: 'Full access to the admin workspace',
});

export const DEFAULT_ROLES = Object.freeze(
  USER_ROLES.map((key) =>
    Object.freeze({
      key,
      name: USER_ROLE_LABELS[key],
      description: USER_ROLE_DESCRIPTIONS[key],
      isSystem: true,
      userCount: 0,
    })
  )
);

const ROLE_KEY_PATTERN = /^[a-z][a-zA-Z0-9_-]{1,63}$/;

// Role definitions come from GET /v1/admin/roles so custom roles are
// assignable, filterable and labelled correctly. The built-in labels above
// remain the offline fallback for a legacy API or a failed role fetch.
export function isRoleKey(value) {
  return typeof value === 'string' && ROLE_KEY_PATTERN.test(value);
}

export function normalizeRoles(roles) {
  if (!Array.isArray(roles)) return [];

  return roles
    .filter(
      (role) =>
        role &&
        typeof role === 'object' &&
        isRoleKey(role.key)
    )
    .map((role) => ({
      key: role.key,
      name:
        typeof role.name === 'string' && role.name.trim()
          ? role.name.trim()
          : roleLabel(role.key),
      description:
        typeof role.description === 'string' ? role.description : '',
      isSystem: role.isSystem === true,
      userCount: Number(role.userCount) || 0,
      permissions: Array.isArray(role.permissions)
        ? role.permissions.filter((permission) => typeof permission === 'string')
        : [],
      version: Math.max(1, Number(role.version) || 1),
      createdAt: role.createdAt || null,
      updatedAt: role.updatedAt || null,
    }));
}

export function findRole(role, roles) {
  if (!Array.isArray(roles)) return null;
  return roles.find((entry) => entry?.key === role) || null;
}

export const USER_SORT_OPTIONS = Object.freeze([
  { value: 'username:asc', label: 'Username A–Z' },
  { value: 'username:desc', label: 'Username Z–A' },
  { value: 'email:asc', label: 'Email A–Z' },
  { value: 'email:desc', label: 'Email Z–A' },
  { value: 'role:asc', label: 'Role' },
]);

export const USER_PAGE_SIZE = 10;
export const USER_MAX_PAGE_SIZE = 50;

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;
export const USER_REASON_MAX_LENGTH = 500;

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SORT_BY_PATTERN =
  /^(username|email|role|createdAt|isEmailVerified):(asc|desc)$/;

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function isObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function roleLabel(role, roles) {
  const definition = findRole(role, roles);
  return (
    definition?.name ||
    USER_ROLE_LABELS[role] ||
    role ||
    'Role unknown'
  );
}

export function roleDescription(role, roles) {
  const definition = findRole(role, roles);
  return (
    definition?.description ||
    USER_ROLE_DESCRIPTIONS[role] ||
    ''
  );
}

export function userProfileFullName(user) {
  const info = user?.profile?.personal_info || {};
  return [info.firstName, info.lastName]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
    .join(' ');
}

export function userDisplayName(user) {
  return (
    userProfileFullName(user) ||
    user?.username ||
    user?.email ||
    'Unknown person'
  );
}

export function userPhotoUrl(user) {
  return user?.profile?.photo?.url || '';
}

export function userInitials(user) {
  const parts = userDisplayName(user)
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatUserDateTime(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';
  return DATE_TIME_FORMAT.format(date);
}

export function getUserProfile(user) {
  if (user?.profile && typeof user.profile === 'object') return user.profile;
  return null;
}

export function validateUserListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = {
    username: firstQueryValue(input?.username),
    role: firstQueryValue(input?.role),
    sortBy: firstQueryValue(input?.sortBy),
    page: firstQueryValue(input?.page),
    limit: firstQueryValue(input?.limit),
  };
  const username = normalizeText(raw.username);
  const role = normalizeText(raw.role);
  const sortBy = normalizeText(raw.sortBy) || 'username:asc';
  const page =
    raw.page === undefined || raw.page === null || raw.page === ''
      ? 1
      : Number(raw.page);
  const limit =
    raw.limit === undefined || raw.limit === null || raw.limit === ''
      ? USER_PAGE_SIZE
      : Number(raw.limit);

  if (username) {
    if (username.length > USERNAME_MAX_LENGTH) {
      errors.username = `Username must be ${USERNAME_MAX_LENGTH} characters or fewer`;
    } else {
      value.username = username;
    }
  }

  if (role) {
    if (isRoleKey(role)) {
      value.role = role;
    } else {
      errors.role = 'Unknown role';
    }
  }

  if (!SORT_BY_PATTERN.test(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  } else {
    value.page = page;
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > USER_MAX_PAGE_SIZE) {
    errors.limit = `Choose between 1 and ${USER_MAX_PAGE_SIZE} people per page`;
  } else {
    value.limit = limit;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

function validateUsername(value, errors) {
  const username = normalizeText(value);

  if (!username) {
    errors.username = 'Enter a username';
    return '';
  }

  if (username.length < USERNAME_MIN_LENGTH) {
    errors.username = `Username must be at least ${USERNAME_MIN_LENGTH} characters`;
    return '';
  }

  if (username.length > USERNAME_MAX_LENGTH) {
    errors.username = `Username must be ${USERNAME_MAX_LENGTH} characters or fewer`;
    return '';
  }

  return username;
}

function validateEmail(value, errors) {
  const email =
    typeof value === 'string' ? value.trim().toLowerCase() : '';

  if (!email) {
    errors.email = 'Enter an email address';
    return '';
  }

  if (email.length > EMAIL_MAX_LENGTH) {
    errors.email = `Email must be ${EMAIL_MAX_LENGTH} characters or fewer`;
    return '';
  }

  if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address';
    return '';
  }

  return email;
}

function passwordBytes(value) {
  return new TextEncoder().encode(value).length;
}

export function validateUserCreate(input = {}, roles = null) {
  const errors = {};
  const username = validateUsername(input.username, errors);
  const email = validateEmail(input.email, errors);
  const password =
    typeof input.password === 'string' ? input.password : '';
  const role = normalizeText(input.role);
  const knownRoles = Array.isArray(roles)
    ? new Set(roles.map((entry) => entry?.key).filter(Boolean))
    : null;

  if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  } else if (passwordBytes(password) > PASSWORD_MAX_BYTES) {
    errors.password = `Password must be ${PASSWORD_MAX_BYTES} bytes or fewer`;
  } else if (!/\d/.test(password) || !/[a-zA-Z]/.test(password)) {
    errors.password = 'Password must contain at least one letter and one number';
  }

  if (!isRoleKey(role) || (knownRoles && !knownRoles.has(role))) {
    errors.role = 'Choose a role';
  }

  const valid = Object.keys(errors).length === 0;

  return {
    valid,
    errors,
    value: valid ? { username, email, password, role } : {},
  };
}

export function validateUserUpdate(input = {}) {
  const errors = {};
  const value = {};
  const hasUsername =
    Object.prototype.hasOwnProperty.call(input, 'username') &&
    typeof input.username === 'string';

  if (!hasUsername) {
    errors.form = 'Enter a username to save';
    return { valid: false, errors, value };
  }

  if (hasUsername) {
    const username = validateUsername(input.username, errors);
    if (username) value.username = username;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateUserEmailChange(input = {}) {
  const errors = {};
  const value = {};
  const newEmail =
    typeof input.newEmail === 'string'
      ? input.newEmail.trim().toLowerCase()
      : '';
  const currentPassword =
    typeof input.currentPassword === 'string' ? input.currentPassword : '';
  const mfaCode =
    typeof input.mfaCode === 'string' ? input.mfaCode.trim() : '';

  if (!newEmail) {
    errors.newEmail = 'Enter the new email address';
  } else if (newEmail.length > EMAIL_MAX_LENGTH) {
    errors.newEmail = `Email must be ${EMAIL_MAX_LENGTH} characters or fewer`;
  } else if (!EMAIL_PATTERN.test(newEmail)) {
    errors.newEmail = 'Enter a valid email address';
  } else {
    value.newEmail = newEmail;
  }

  if (!currentPassword) {
    errors.currentPassword = 'Enter your current password';
  } else {
    value.currentPassword = currentPassword;
  }

  if (mfaCode.length > 64) {
    errors.mfaCode = 'Authentication codes must be 64 characters or fewer';
  } else if (mfaCode) {
    value.mfaCode = mfaCode;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateUserRoleUpdate(input = {}, roles = null) {
  const errors = {};
  const role = normalizeText(input.role);
  const knownRoles = Array.isArray(roles)
    ? new Set(roles.map((entry) => entry?.key).filter(Boolean))
    : null;

  if (!isRoleKey(role) || (knownRoles && !knownRoles.has(role))) {
    errors.role = 'Choose a valid role';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: Object.keys(errors).length === 0 ? { role } : {},
  };
}

export function validateUserDeleteReason(input) {
  const reason = normalizeText(input);

  if (reason.length > USER_REASON_MAX_LENGTH) {
    return {
      valid: false,
      message: `Reason must be ${USER_REASON_MAX_LENGTH} characters or fewer`,
      value: '',
    };
  }

  return { valid: true, message: '', value: reason };
}
