import test from 'node:test';
import assert from 'node:assert/strict';

import { channelIdentity, createMemberHash } from '../../lib/channel.js';

// Reference values published in Channel Talk's member hash documentation.
const SECRET = '4629de5def93d6a2abea6afa9bd5476d9c6cbc04223f9a2f7e517b535dde3e25';
const HASH = '99427c7bba36a6902c5fd6383f2fb0214d19b81023296b4bd6b9e024836afea2';

test('createMemberHash matches the Channel reference vector', () => {
  assert.equal(createMemberHash('lucas', SECRET), HASH);
});

test('createMemberHash requires a member id and secret', () => {
  assert.throws(() => createMemberHash('', SECRET), TypeError);
  assert.throws(() => createMemberHash('lucas', ''), TypeError);
});

test('channelIdentity exposes only the id and public profile', () => {
  const identity = channelIdentity(
    {
      id: 'u1',
      username: 'Tendai',
      email: 'tendai@example.com',
      password: 'never-sent',
      role: 'admin',
    },
    SECRET
  );

  assert.deepEqual(identity, {
    memberId: 'u1',
    memberHash: createMemberHash('u1', SECRET),
    profile: { name: 'Tendai', email: 'tendai@example.com' },
  });
});
