import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isSessionExpiredError,
  safeNextPath,
  sessionNoticeCopy,
  sessionNoticeFromError,
  signInPath,
  SESSION_EXPIRED,
  SESSION_IDLE,
} from '../../lib/session-notice.js';

test('sessionNoticeFromError maps an idle timeout to the idle notice', () => {
  assert.equal(
    sessionNoticeFromError({
      status: 401,
      errorCode: 'SESSION_IDLE_TIMEOUT',
    }),
    SESSION_IDLE
  );
});

test('sessionNoticeFromError maps other lost sessions to the expired notice', () => {
  assert.equal(sessionNoticeFromError({ status: 401 }), SESSION_EXPIRED);
  assert.equal(
    sessionNoticeFromError({ status: 401, errorCode: 'UNAUTHORIZED' }),
    SESSION_EXPIRED
  );
});

test('sessionNoticeFromError ignores MFA and password failures', () => {
  for (const errorCode of [
    'INVALID_PASSWORD',
    'MFA_CODE_INVALID',
    'MFA_NOT_ENABLED',
    'MFA_REQUIRED_BY_POLICY',
  ]) {
    assert.equal(
      sessionNoticeFromError({ status: 401, errorCode }),
      '',
      errorCode
    );
    assert.equal(isSessionExpiredError({ status: 401, errorCode }), false);
  }

  assert.equal(sessionNoticeFromError({ status: 403 }), '');
  assert.equal(sessionNoticeFromError({ status: 400 }), '');
  assert.equal(sessionNoticeFromError(null), '');
});

test('signInPath preserves the next path and adds a known notice', () => {
  assert.equal(
    signInPath('/account/security', 'idle'),
    '/login?session=idle&next=%2Faccount%2Fsecurity'
  );
  assert.equal(
    signInPath('/account/bookings', 'expired'),
    '/login?session=expired&next=%2Faccount%2Fbookings'
  );
  assert.equal(
    signInPath('/account/invoices/inv-1?tab=links', 'expired'),
    '/login?session=expired&next=%2Faccount%2Finvoices%2Finv-1%3Ftab%3Dlinks'
  );
});

test('signInPath omits reasons it does not know and handles a missing next', () => {
  assert.equal(
    signInPath('/account/security', ''),
    '/login?next=%2Faccount%2Fsecurity'
  );
  assert.equal(
    signInPath('/account/security', 'bogus'),
    '/login?next=%2Faccount%2Fsecurity'
  );
  assert.equal(signInPath('', 'idle'), '/login?session=idle');
  assert.equal(signInPath(undefined, 'expired'), '/login?session=expired');
  assert.equal(signInPath('', ''), '/login');
});

test('signInPath never carries an off-site destination', () => {
  assert.equal(
    signInPath('https://evil.test', 'idle'),
    '/login?session=idle&next=%2F'
  );
  assert.equal(
    signInPath('//evil.test', 'idle'),
    '/login?session=idle&next=%2F'
  );
  assert.equal(
    signInPath('/\\evil.test', 'idle'),
    '/login?session=idle&next=%2F'
  );
  assert.equal(safeNextPath('javascript:alert(1)'), '/');
  assert.equal(safeNextPath('/account/notifications'), '/account/notifications');
});

test('sessionNoticeCopy explains idle and expired sessions', () => {
  assert.match(sessionNoticeCopy(SESSION_IDLE), /inactivity/i);
  assert.match(sessionNoticeCopy(SESSION_EXPIRED), /expired/i);
  assert.equal(sessionNoticeCopy('something-else'), '');
});

test('unknown and missing error codes do not count as MFA failures', () => {
  assert.equal(isSessionExpiredError({ status: 401, errorCode: 'SOMETHING_NEW' }), true);
  assert.equal(isSessionExpiredError({ status: 401 }), true);
  assert.equal(isSessionExpiredError(undefined), false);
});
