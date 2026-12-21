import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canAccessPath,
  canAny,
  hasPermission,
  normalizeAdminPath,
  normalizeEffectivePermissions,
  requiredPermissionsForPath,
} from '../../lib/permissions.js';

const ADMIN = {
  permissions: ['roles.read', 'media.read', 'audit.read'],
  rights: ['manageUsers', 'manageTours'],
};

test('normalizeEffectivePermissions deduplicates and sorts both credential lists', () => {
  const result = normalizeEffectivePermissions({
    subjectId: 42,
    role: 'admin',
    permissions: ['roles.read', 'roles.read', '', null, 'media.read'],
    rights: ['manageTours', 'manageUsers'],
  });

  assert.deepEqual(result, {
    subjectId: '42',
    role: 'admin',
    permissions: ['media.read', 'roles.read'],
    rights: ['manageTours', 'manageUsers'],
  });

  assert.deepEqual(normalizeEffectivePermissions(null), {
    subjectId: null,
    role: null,
    permissions: [],
    rights: [],
  });
});

test('hasPermission accepts either a granular permission or a legacy right', () => {
  assert.equal(hasPermission(ADMIN, 'roles.read'), true);
  assert.equal(hasPermission(ADMIN, 'manageUsers'), true);
  assert.equal(hasPermission(ADMIN, 'roles.manage'), false);
  assert.equal(hasPermission(ADMIN, ''), true);
  assert.equal(canAny(ADMIN, ['roles.manage', 'media.read']), true);
  assert.equal(canAny(ADMIN, ['roles.manage', 'security.read']), false);
  assert.equal(canAny(ADMIN, []), true);
});

test('an admin without resolved permission lists is not hidden by accident', () => {
  assert.equal(hasPermission({ id: '1' }, 'roles.manage'), true);
  assert.equal(hasPermission({ permissions: [], rights: [] }, 'roles.manage'), false);
});

test('normalizeAdminPath strips queries, hashes and trailing slashes', () => {
  assert.equal(normalizeAdminPath('/bookings/abc?tab=1'), '/bookings/abc');
  assert.equal(normalizeAdminPath('/media/#top'), '/media');
  assert.equal(normalizeAdminPath(''), '/');
  assert.equal(normalizeAdminPath('/'), '/');
});

test('requiredPermissionsForPath uses the longest matching prefix', () => {
  assert.deepEqual(requiredPermissionsForPath('/'), []);
  assert.deepEqual(requiredPermissionsForPath('/bookings/123'), [
    'manageBookings',
    'bookings.read',
  ]);
  assert.deepEqual(requiredPermissionsForPath('/settings/security'), []);
  assert.deepEqual(requiredPermissionsForPath('/media/abc'), ['media.read']);
  assert.deepEqual(requiredPermissionsForPath('/roles'), ['roles.read']);
  assert.deepEqual(requiredPermissionsForPath('/unknown/page'), []);
});

test('canAccessPath gates navigation targets from effective credentials', () => {
  assert.equal(canAccessPath(ADMIN, '/'), true);
  assert.equal(canAccessPath(ADMIN, '/settings'), true);
  assert.equal(canAccessPath(ADMIN, '/media'), true);
  assert.equal(canAccessPath(ADMIN, '/recovery/audit'), true);
  assert.equal(canAccessPath(ADMIN, '/roles'), true);

  // manageUsers covers the People and recovery pages; manageTours covers the
  // tours page only.
  assert.equal(canAccessPath(ADMIN, '/people/123'), true);
  assert.equal(canAccessPath(ADMIN, '/content/tours/new'), true);
  assert.equal(canAccessPath(ADMIN, '/content/attractions'), false);
  assert.equal(canAccessPath(ADMIN, '/finance/payments'), false);
  assert.equal(canAccessPath(ADMIN, '/bookings'), false);
});

test('a caller with no credentials can still reach the overview and settings', () => {
  const empty = { permissions: [], rights: [] };

  assert.equal(canAccessPath(empty, '/'), true);
  assert.equal(canAccessPath(empty, '/settings'), true);
  assert.equal(canAccessPath(empty, '/media'), false);
  assert.equal(canAccessPath(empty, '/bookings'), false);
});

test('granular operational permissions unlock their page', () => {
  const reader = {
    permissions: ['bookings.read', 'payments.read', 'payouts.read', 'people.read', 'reviews.read'],
    rights: [],
  };

  assert.equal(canAccessPath(reader, '/bookings'), true);
  assert.equal(canAccessPath(reader, '/finance/payments/abc'), true);
  assert.equal(canAccessPath(reader, '/finance/payouts'), true);
  assert.equal(canAccessPath(reader, '/people'), true);
  assert.equal(canAccessPath(reader, '/reviews'), true);
  assert.equal(canAccessPath(reader, '/finance/ledger'), false);
});

test('creation routes need the matching manage credential, not read-only access', () => {
  const reader = {
    permissions: ['bookings.read', 'payouts.read', 'people.read'],
    rights: [],
  };

  assert.equal(canAccessPath(reader, '/people'), true);
  assert.equal(canAccessPath(reader, '/people/new'), false);
  assert.equal(canAccessPath(reader, '/finance/payouts'), true);
  assert.equal(canAccessPath(reader, '/finance/payouts/new'), false);

  const manager = { permissions: [], rights: ['managePayments', 'manageUsers'] };
  assert.equal(canAccessPath(manager, '/people/new'), true);
  assert.equal(canAccessPath(manager, '/finance/payouts/new'), true);
});

test('support and reporting pages follow their granular permissions', () => {
  const supporter = { permissions: ['support.read'], rights: [] };
  const analyst = { permissions: ['analytics.read'], rights: [] };

  assert.equal(canAccessPath(supporter, '/support'), true);
  assert.equal(canAccessPath(supporter, '/support/000000000000000000000001'), true);
  assert.equal(canAccessPath(supporter, '/reports'), false);
  assert.equal(canAccessPath(analyst, '/reports'), true);
  assert.equal(canAccessPath(analyst, '/support'), false);

  const nobody = { permissions: [], rights: [] };
  assert.equal(canAccessPath(nobody, '/support'), false);
  assert.equal(canAccessPath(nobody, '/reports'), false);
});

test('finance promo, gift-card and deposit-schedule pages use the matching credentials', () => {
  const promoter = { permissions: ['promotions.manage'], rights: [] };
  const giftcarder = { permissions: ['giftcards.manage'], rights: [] };
  const payer = { permissions: [], rights: ['managePayments'] };

  assert.equal(canAccessPath(promoter, '/finance/promo-codes'), true);
  assert.equal(canAccessPath(promoter, '/finance/gift-cards'), false);
  assert.equal(canAccessPath(giftcarder, '/finance/gift-cards/abc'), true);
  assert.equal(canAccessPath(giftcarder, '/finance/gift-card-exceptions'), true);
  assert.equal(canAccessPath(giftcarder, '/finance/promo-codes'), false);
  assert.equal(canAccessPath(payer, '/finance/deposit-schedules/abc'), true);
  assert.equal(canAccessPath(payer, '/finance/promo-codes'), false);

  const empty = { permissions: [], rights: [] };
  assert.equal(canAccessPath(empty, '/finance/promo-codes'), false);
  assert.equal(canAccessPath(empty, '/finance/gift-cards'), false);
  assert.equal(canAccessPath(empty, '/finance/gift-card-exceptions'), false);
  assert.equal(canAccessPath(empty, '/finance/deposit-schedules'), false);
});

test('invoice pages follow invoices.read and mutations require invoices.manage', () => {
  const reader = { permissions: ['invoices.read'], rights: [] };
  const manager = { permissions: ['invoices.manage'], rights: [] };

  assert.equal(canAccessPath(reader, '/finance/invoices'), true);
  assert.equal(canAccessPath(reader, '/finance/invoices/abc'), true);
  assert.equal(hasPermission(reader, 'invoices.manage'), false);
  assert.equal(hasPermission(manager, 'invoices.read'), false);
  assert.equal(canAccessPath({ permissions: [], rights: [] }, '/finance/invoices'), false);
});

test('reconciliation and accounting export pages follow their read credentials', () => {
  const rec = { permissions: ['reconciliation.read'], rights: [] };
  const accounting = { permissions: ['accounting.read'], rights: [] };

  assert.equal(canAccessPath(rec, '/finance/reconciliation'), true);
  assert.equal(canAccessPath(rec, '/finance/accounting-exports'), false);
  assert.equal(canAccessPath(accounting, '/finance/accounting-exports'), true);
  assert.equal(canAccessPath(accounting, '/finance/reconciliation'), false);
  assert.equal(
    canAccessPath({ permissions: [], rights: [] }, '/finance/reconciliation'),
    false
  );
  assert.equal(
    canAccessPath({ permissions: [], rights: [] }, '/finance/accounting-exports'),
    false
  );
});

test('communications pages follow their read/manage credentials', () => {
  const outbox = { permissions: ['notifications.read'], rights: [] };
  const templates = { permissions: ['templates.read'], rights: [] };
  const announcer = { permissions: ['announcements.manage'], rights: [] };

  assert.equal(canAccessPath(outbox, '/communications/notifications'), true);
  assert.equal(canAccessPath(outbox, '/communications/templates'), false);
  assert.equal(canAccessPath(templates, '/communications/templates/abc'), true);
  assert.equal(canAccessPath(templates, '/communications/announcements'), false);
  assert.equal(canAccessPath(announcer, '/communications/announcements/abc'), true);
  assert.equal(canAccessPath(announcer, '/communications/notifications'), false);
  assert.equal(
    canAccessPath({ permissions: [], rights: [] }, '/communications/notifications'),
    false
  );
});

test('operations pages follow the granular approval and deletion permission names', () => {
  const approver = { permissions: ['approvals.read'], rights: [] };
  const deleter = { permissions: ['deletionBatches.read'], rights: [] };

  assert.deepEqual(requiredPermissionsForPath('/operations/approvals'), ['approvals.read']);
  assert.deepEqual(
    requiredPermissionsForPath('/operations/approvals/abc'),
    ['approvals.read']
  );
  assert.deepEqual(
    requiredPermissionsForPath('/operations/deletion-batches/abc'),
    ['deletionBatches.read']
  );
  assert.equal(canAccessPath(approver, '/operations/approvals'), true);
  assert.equal(canAccessPath(approver, '/operations/deletion-batches'), false);
  assert.equal(canAccessPath(deleter, '/operations/deletion-batches'), true);
  assert.equal(canAccessPath(deleter, '/operations/approvals'), false);
  assert.equal(
    canAccessPath({ permissions: [], rights: [] }, '/operations/approvals'),
    false
  );
  assert.equal(
    canAccessPath({ permissions: [], rights: [] }, '/operations/deletion-batches'),
    false
  );
});

test('bulk operation pages follow operations.read', () => {
  const operator = { permissions: ['operations.read'], rights: [] };

  assert.deepEqual(
    requiredPermissionsForPath('/operations/bulk-operations'),
    ['operations.read']
  );
  assert.deepEqual(
    requiredPermissionsForPath('/operations/bulk-operations/new'),
    ['operations.read']
  );
  assert.deepEqual(
    requiredPermissionsForPath('/operations/bulk-operations/abc'),
    ['operations.read']
  );
  assert.equal(canAccessPath(operator, '/operations/bulk-operations'), true);
  assert.equal(canAccessPath(operator, '/operations/approvals'), false);
  assert.equal(
    canAccessPath({ permissions: [], rights: [] }, '/operations/bulk-operations'),
    false
  );
});

test('export centre and job health pages follow their read permissions', () => {
  const exporter = { permissions: ['exports.read'], rights: [] };
  const jobReader = { permissions: ['jobs.read'], rights: [] };

  assert.deepEqual(requiredPermissionsForPath('/operations/exports'), ['exports.read']);
  assert.deepEqual(
    requiredPermissionsForPath('/operations/exports/abc'),
    ['exports.read']
  );
  assert.deepEqual(requiredPermissionsForPath('/operations/jobs'), ['jobs.read']);
  assert.deepEqual(
    requiredPermissionsForPath('/operations/jobs/notifications%3Asend'),
    ['jobs.read']
  );
  assert.equal(canAccessPath(exporter, '/operations/exports'), true);
  assert.equal(canAccessPath(exporter, '/operations/jobs'), false);
  assert.equal(canAccessPath(jobReader, '/operations/jobs'), true);
  assert.equal(canAccessPath(jobReader, '/operations/exports'), false);
  assert.equal(
    canAccessPath({ permissions: [], rights: [] }, '/operations/exports'),
    false
  );
  assert.equal(
    canAccessPath({ permissions: [], rights: [] }, '/operations/jobs'),
    false
  );
});

test('webhook pages follow webhooks.read', () => {
  const reader = { permissions: ['webhooks.read'], rights: [] };

  assert.deepEqual(requiredPermissionsForPath('/operations/webhooks'), ['webhooks.read']);
  assert.deepEqual(
    requiredPermissionsForPath('/operations/webhooks/000000000000000000000001'),
    ['webhooks.read']
  );
  assert.equal(canAccessPath(reader, '/operations/webhooks'), true);
  assert.equal(canAccessPath(reader, '/operations/approvals'), false);
  assert.equal(
    canAccessPath({ permissions: [], rights: [] }, '/operations/webhooks'),
    false
  );
});
