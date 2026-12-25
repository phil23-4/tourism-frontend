import test from 'node:test';
import assert from 'node:assert/strict';

import {
  validateAccountInput,
  validateEmailChangeRequest,
  validatePasswordChange,
  validateProfileInput,
} from '../../lib/account.js';

test('validateAccountInput normalises username and rejects direct email edits', () => {
  const result = validateAccountInput({
    username: '  Tendai  ',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    username: 'Tendai',
  });

  const withEmail = validateAccountInput({
    username: 'Tendai',
    email: 'Tendai@Example.COM',
  });
  assert.equal(withEmail.valid, false);
  assert.match(withEmail.errors.email, /email-change form/);
});

test('validateAccountInput rejects short usernames', () => {
  const result = validateAccountInput({ username: 'ti', email: 'not-an-email' });

  assert.equal(result.valid, false);
  assert.match(result.errors.username, /3 and 30/);
});

test('validateEmailChangeRequest checks the new address and reauthentication fields', () => {
  const valid = validateEmailChangeRequest({
    newEmail: '  New@Example.com ',
    currentPassword: 'current-password',
    mfaCode: ' 123456 ',
  });

  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    newEmail: 'new@example.com',
    currentPassword: 'current-password',
    mfaCode: '123456',
  });

  const withoutMfa = validateEmailChangeRequest({
    newEmail: 'new@example.com',
    currentPassword: 'current-password',
  });
  assert.equal(withoutMfa.valid, true);
  assert.equal(withoutMfa.value.mfaCode, undefined);

  const invalid = validateEmailChangeRequest({
    newEmail: 'not-an-email',
    currentPassword: '',
    mfaCode: 'x'.repeat(65),
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.newEmail);
  assert.ok(invalid.errors.currentPassword);
  assert.ok(invalid.errors.mfaCode);
});

test('validateProfileInput keeps the nested API shape and drops blank fields', () => {
  const result = validateProfileInput({
    personal_info: { firstName: ' Tendai ', lastName: '', age: '38' },
    contact_details: {
      phone: { mobile: ' +263 77 100 1001 ', work: '' },
      email: { personal: ' ME@Example.com ', work: '' },
      social_media: { x: 'https://x.com/tendai', linkedin: '' },
    },
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    personal_info: { firstName: 'Tendai', age: 38 },
    contact_details: {
      phone: { mobile: '+263 77 100 1001' },
      email: { personal: 'me@example.com' },
      social_media: { x: 'https://x.com/tendai' },
    },
  });
});

test('validateProfileInput allows clearing a section by sending it empty', () => {
  const result = validateProfileInput({ personal_info: { firstName: '', lastName: '' } });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, { personal_info: {} });
});

test('validateProfileInput rejects invalid ages and contact emails', () => {
  const result = validateProfileInput({
    personal_info: { age: '12.5' },
    contact_details: { email: { personal: 'nope' } },
  });

  assert.equal(result.valid, false);
  assert.match(result.errors.age, /between 0 and 150/);
  assert.match(result.errors.personalEmail, /valid personal email/);
});

test('validateProfileInput requires at least one section', () => {
  const result = validateProfileInput({});

  assert.equal(result.valid, false);
  assert.match(result.errors.form, /Nothing to update/);
});

test('validateProfileInput normalises emergency contacts and allows clearing them', () => {
  const result = validateProfileInput({
    emergency_contacts: [
      {
        name: '  Rudo  ',
        relationship: ' Partner ',
        phone: ' +263 77 000 0000 ',
        notes: '',
      },
      { name: '', relationship: '', phone: '', notes: '' },
    ],
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    emergency_contacts: [
      {
        name: 'Rudo',
        relationship: 'Partner',
        phone: '+263 77 000 0000',
      },
    ],
  });

  const cleared = validateProfileInput({ emergency_contacts: [] });
  assert.equal(cleared.valid, true);
  assert.deepEqual(cleared.value, { emergency_contacts: [] });
});

test('validateProfileInput requires a name on a partly filled emergency contact', () => {
  const result = validateProfileInput({
    emergency_contacts: [{ phone: '+263 77 000 0000' }],
  });

  assert.equal(result.valid, false);
  assert.match(result.errors.emergencyName, /name/);
});

test('validateProfileInput limits emergency contacts to five', () => {
  const result = validateProfileInput({
    emergency_contacts: Array.from({ length: 6 }, (_, index) => ({
      name: `Contact ${index}`,
    })),
  });

  assert.equal(result.valid, false);
  assert.match(result.errors.emergency_contacts, /5/);
});

test('validatePasswordChange enforces the API password rules', () => {
  assert.equal(
    validatePasswordChange({ currentPassword: 'OldPass1', password: 'NewPass2' }).valid,
    true
  );

  const short = validatePasswordChange({
    currentPassword: 'OldPass1',
    password: 'short1',
  });
  assert.equal(short.valid, false);
  assert.match(short.errors.password, /8 characters/);

  const lettersOnly = validatePasswordChange({
    currentPassword: 'OldPass1',
    password: 'onlyletters',
  });
  assert.equal(lettersOnly.valid, false);
  assert.match(lettersOnly.errors.password, /letter and one number/);

  const same = validatePasswordChange({
    currentPassword: 'OldPass1',
    password: 'OldPass1',
  });
  assert.equal(same.valid, false);
  assert.match(same.errors.password, /different/);
});
