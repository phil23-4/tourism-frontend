import test from 'node:test';
import assert from 'node:assert/strict';

import { validateNewPassword } from '../../lib/password.js';

test('validateNewPassword mirrors the API password rule', () => {
  assert.equal(validateNewPassword('secret123').valid, true);
  assert.match(validateNewPassword('').message, /Enter a password/);
  assert.match(validateNewPassword('short1').message, /8 characters/);
  assert.match(validateNewPassword('onlyletters').message, /letter and one number/);
  assert.equal(validateNewPassword('a1' + 'x'.repeat(70)).valid, true);
  assert.match(validateNewPassword('a1' + 'x'.repeat(71)).message, /72 bytes/);
  assert.match(validateNewPassword('a1' + 'é'.repeat(36)).message, /72 bytes/);
});
