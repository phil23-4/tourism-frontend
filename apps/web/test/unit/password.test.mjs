import test from 'node:test';
import assert from 'node:assert/strict';

import { validateNewPassword } from '../../lib/password.js';

test('validateNewPassword mirrors the API password rule', () => {
  assert.equal(validateNewPassword('secret123').valid, true);
  assert.match(validateNewPassword('').message, /Enter a password/);
  assert.match(validateNewPassword('short1').message, /8 characters/);
  assert.match(validateNewPassword('onlyletters').message, /letter and one number/);
});
