import test from 'node:test';
import assert from 'node:assert/strict';

import {
  USER_PAGE_SIZE,
  formatUserDateTime,
  getUserProfile,
  isObjectId,
  roleDescription,
  roleLabel,
  userDisplayName,
  userInitials,
  userPhotoUrl,
  userProfileFullName,
  validateUserCreate,
  validateUserDeleteReason,
  validateUserEmailChange,
  validateUserListQuery,
  validateUserRoleUpdate,
  validateUserUpdate,
} from '../../lib/users.js';

const USER_ID = 'a'.repeat(24);
const GUIDE_ID = 'b'.repeat(24);
const LEAD_GUIDE_ID = 'c'.repeat(24);

test('validateUserListQuery applies defaults and accepts supported filters', () => {
  const defaults = validateUserListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    sortBy: 'username:asc',
    page: 1,
    limit: USER_PAGE_SIZE,
  });

  const result = validateUserListQuery({
    username: '  tendai  ',
    role: 'guide',
    sortBy: 'email:desc',
    page: '2',
    limit: '20',
  });

  assert.equal(result.valid, true);
  assert.equal(result.value.username, 'tendai');
  assert.equal(result.value.role, 'guide');
  assert.equal(result.value.sortBy, 'email:desc');
  assert.equal(result.value.page, 2);
  assert.equal(result.value.limit, 20);
});

test('validateUserListQuery uses the first repeated value and rejects bad filters', () => {
  const repeated = validateUserListQuery({
    role: ['leadGuide', 'guide'],
    page: ['3', '9'],
  });
  assert.equal(repeated.valid, true);
  assert.equal(repeated.value.role, 'leadGuide');
  assert.equal(repeated.value.page, 3);

  assert.equal(validateUserListQuery({ role: 'support' }).valid, true);
  assert.ok(validateUserListQuery({ role: 'Bad Role' }).errors.role);
  assert.ok(validateUserListQuery({ sortBy: 'password:asc' }).errors.sortBy);
  assert.ok(validateUserListQuery({ page: '0' }).errors.page);
  assert.ok(validateUserListQuery({ limit: '51' }).errors.limit);
  assert.ok(
    validateUserListQuery({ username: 'x'.repeat(31) }).errors.username
  );
});

test('validateUserCreate validates username, email, password and role', () => {
  const valid = validateUserCreate({
    username: '  tendai  ',
    email: '  Tendai@Example.com ',
    password: 'password1',
    role: 'guide',
  });

  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    username: 'tendai',
    email: 'tendai@example.com',
    password: 'password1',
    role: 'guide',
  });

  assert.ok(validateUserCreate({ ...valid.value, username: 'ab' }).errors.username);
  assert.ok(validateUserCreate({ ...valid.value, email: 'nope' }).errors.email);
  assert.ok(validateUserCreate({ ...valid.value, password: 'short1' }).errors.password);
  assert.ok(validateUserCreate({ ...valid.value, password: 'onlyletters' }).errors.password);
  assert.ok(validateUserCreate({ ...valid.value, password: '12345678' }).errors.password);
  assert.ok(
    validateUserCreate({ ...valid.value, password: 'a1' + 'x'.repeat(71) }).errors
      .password
  );
  assert.ok(validateUserCreate({ ...valid.value, role: 'Bad Role' }).errors.role);

  const custom = validateUserCreate(
    { ...valid.value, role: 'support' },
    [
      { key: 'user', name: 'Traveller' },
      { key: 'support', name: 'Support agent' },
    ]
  );
  assert.equal(custom.valid, true);
  assert.equal(custom.value.role, 'support');
  assert.ok(
    validateUserCreate(
      { ...valid.value, role: 'operator' },
      [{ key: 'support', name: 'Support agent' }]
    ).errors.role
  );
});

test('validateUserUpdate accepts only a username', () => {
  const usernameOnly = validateUserUpdate({ username: 'new-name' });
  assert.equal(usernameOnly.valid, true);
  assert.deepEqual(usernameOnly.value, { username: 'new-name' });

  const emailOnly = validateUserUpdate({ email: 'new@example.com' });
  assert.equal(emailOnly.valid, false);
  assert.ok(emailOnly.errors.form);

  const neither = validateUserUpdate({});
  assert.equal(neither.valid, false);
  assert.ok(neither.errors.form);
});

test('validateUserEmailChange validates the new address and reauthentication', () => {
  const valid = validateUserEmailChange({
    newEmail: ' NEW@Example.com ',
    currentPassword: 'admin-password',
    mfaCode: ' 123456 ',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    newEmail: 'new@example.com',
    currentPassword: 'admin-password',
    mfaCode: '123456',
  });

  const invalid = validateUserEmailChange({
    newEmail: 'bad',
    currentPassword: '',
    mfaCode: 'x'.repeat(65),
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.newEmail);
  assert.ok(invalid.errors.currentPassword);
  assert.ok(invalid.errors.mfaCode);
});

test('role, deletion and reason validators enforce bounds', () => {
  assert.equal(validateUserRoleUpdate({ role: 'admin' }).valid, true);
  assert.equal(validateUserRoleUpdate({ role: 'support' }).valid, true);
  assert.equal(validateUserRoleUpdate({ role: 'Bad Role' }).valid, false);
  assert.equal(
    validateUserRoleUpdate(
      { role: 'owner' },
      [{ key: 'support', name: 'Support agent' }]
    ).valid,
    false
  );
  assert.deepEqual(validateUserDeleteReason('  Duplicate  '), {
    valid: true,
    message: '',
    value: 'Duplicate',
  });
  assert.equal(validateUserDeleteReason('x'.repeat(501)).valid, false);
});

test('user presentation helpers handle profiles and fallbacks', () => {
  const user = {
    id: USER_ID,
    username: 'tendai',
    email: 'tendai@example.com',
    role: 'leadGuide',
    profile: {
      personal_info: { firstName: 'Tendai', lastName: 'Moyo', age: 0 },
      contact_details: {
        phone: { mobile: '+263...' },
      },
      photo: { url: 'https://res.cloudinary.com/demo/avatar.jpg' },
    },
  };

  assert.equal(isObjectId(USER_ID), true);
  assert.equal(isObjectId('nope'), false);
  assert.equal(roleLabel('leadGuide'), 'Lead guide');
  assert.match(roleDescription('admin'), /Full access/);
  assert.equal(userProfileFullName(user), 'Tendai Moyo');
  assert.equal(userDisplayName(user), 'Tendai Moyo');
  assert.equal(userDisplayName({ username: 'fallback' }), 'fallback');
  assert.equal(userDisplayName({}), 'Unknown person');
  assert.equal(userInitials(user), 'TM');
  assert.equal(userInitials({ username: 'tendai' }), 'TE');
  assert.equal(userPhotoUrl(user), 'https://res.cloudinary.com/demo/avatar.jpg');
  assert.equal(getUserProfile(user), user.profile);
  assert.equal(getUserProfile({}), null);
  assert.ok(formatUserDateTime('2026-12-17T12:00:00.000Z'));
});
