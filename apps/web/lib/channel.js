import crypto from 'node:crypto';

// Channel Talk (channel.io) verifies signed-in members with an HMAC-SHA256
// digest of `memberId`. The secret key issued in the Channel dashboard is
// hex-encoded; their official examples decode it before using it as the HMAC
// key. Accept a plain-text key as a fallback so a non-hex key still works.
const HEX_SECRET = /^(?:[0-9a-fA-F]{2})+$/;

export function createMemberHash(memberId, secretKey) {
  if (!memberId) throw new TypeError('memberId is required');
  if (!secretKey) throw new TypeError('secretKey is required');

  const key = HEX_SECRET.test(secretKey)
    ? Buffer.from(secretKey, 'hex')
    : Buffer.from(secretKey, 'utf8');

  return crypto.createHmac('sha256', key).update(String(memberId)).digest('hex');
}

// The shape expected by ChannelService.boot(). Keep the profile limited to
// what the account already exposes to the browser.
export function channelIdentity(user, secretKey) {
  const memberId = String(user.id);
  const profile = {};

  if (user.username) profile.name = String(user.username);
  if (user.email) profile.email = String(user.email);

  return {
    memberId,
    memberHash: createMemberHash(memberId, secretKey),
    profile,
  };
}
