import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AUDIT_ACTIONS,
  AUDIT_FILTER_RESOURCE_TYPES,
  AUDIT_PAGE_SIZE,
  AUDIT_RESOURCE_TYPES,
  DELETED_PAGE_SIZE,
  auditResourceHref,
  deletedResourceSubtitle,
  deletedResourceSummary,
  deletedResourceTitle,
  formatRecoveryDateTime,
  isOwnRestoreRequest,
  relationId,
  resourceTypeLabel,
  restoreRequestCanCancel,
  restoreRequestCanDecide,
  restoreRequestRequesterId,
  restoreRequestResourceHref,
  restoreRequestStatusLabel,
  shortId,
  validateAuditListQuery,
  validateDeletedListQuery,
  validateDeletedResourceParams,
  validateRestoreRequestCreateInput,
  validateRestoreRequestDecisionInput,
  validateRestoreRequestListQuery,
} from '../../lib/recovery.js';

const RECORD_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);
const ADMIN_ID = 'c'.repeat(24);

test('restore request validators apply defaults and reject bad filters', () => {
  const list = validateRestoreRequestListQuery({});
  assert.equal(list.valid, true);
  assert.deepEqual(list.value, {});

  const filtered = validateRestoreRequestListQuery({
    status: 'pending',
    resourceType: 'attraction',
  });
  assert.equal(filtered.valid, true);
  assert.equal(filtered.value.resourceType, 'attraction');
  assert.ok(validateRestoreRequestListQuery({ status: 'decided' }).errors.status);
  assert.ok(
    validateRestoreRequestListQuery({ resourceType: 'booking' }).errors
      .resourceType
  );

  const create = validateRestoreRequestCreateInput({
    resourceType: 'tour',
    resourceId: RECORD_ID,
    reason: '  Owner asked for recovery  ',
  });
  assert.equal(create.valid, true);
  assert.equal(create.value.reason, 'Owner asked for recovery');
  assert.ok(
    validateRestoreRequestCreateInput({
      resourceType: 'tour',
      resourceId: RECORD_ID,
      reason: 'no',
    }).errors.reason
  );
  assert.ok(
    validateRestoreRequestCreateInput({
      resourceType: 'tour',
      resourceId: 'nope',
      reason: 'Valid reason',
    }).errors.resourceId
  );

  const decision = validateRestoreRequestDecisionInput({
    status: 'approved',
    decisionReason: '  Verified owner request  ',
  });
  assert.equal(decision.valid, true);
  assert.equal(decision.value.decisionReason, 'Verified owner request');
  assert.ok(
    validateRestoreRequestDecisionInput({ status: 'cancelled' }).errors.status
  );
  assert.ok(
    validateRestoreRequestDecisionInput({
      status: 'rejected',
      decisionReason: 'x'.repeat(501),
    }).errors.decisionReason
  );
});

test('deleted resource validators enforce resource type and ids', () => {
  const list = validateDeletedListQuery({ resourceType: 'destination' });
  assert.equal(list.valid, true);
  assert.equal(list.value.page, 1);
  assert.equal(list.value.limit, DELETED_PAGE_SIZE);
  assert.ok(validateDeletedListQuery({}).errors.resourceType);
  assert.ok(validateDeletedListQuery({ resourceType: 'booking' }).errors.resourceType);
  assert.ok(
    validateDeletedListQuery({ resourceType: 'user', limit: 101 }).errors.limit
  );

  const params = validateDeletedResourceParams('user', RECORD_ID);
  assert.equal(params.valid, true);
  assert.equal(params.value.id, RECORD_ID);
  assert.ok(validateDeletedResourceParams('unknown', RECORD_ID).errors.resourceType);
  assert.ok(validateDeletedResourceParams('user', 'nope').errors.id);
});

test('audit query validator checks filters, ids and pagination', () => {
  const defaults = validateAuditListQuery({});
  assert.equal(defaults.valid, true);
  assert.equal(defaults.value.page, 1);
  assert.equal(defaults.value.limit, AUDIT_PAGE_SIZE);

  const filtered = validateAuditListQuery({
    action: 'content.deleted',
    resourceType: 'tour',
    resourceId: RECORD_ID,
    batchId: 'batch-1',
    page: '2',
    limit: '50',
  });
  assert.equal(filtered.valid, true);
  assert.equal(filtered.value.action, 'content.deleted');
  assert.equal(filtered.value.resourceId, RECORD_ID);
  assert.equal(filtered.value.batchId, 'batch-1');
  assert.equal(filtered.value.page, 2);
  assert.equal(filtered.value.limit, 50);

  assert.ok(validateAuditListQuery({ resourceType: 'not_a_type' }).errors.resourceType);
  assert.ok(validateAuditListQuery({ resourceId: 'nope' }).errors.resourceId);
  assert.ok(
    validateAuditListQuery({ action: 'x'.repeat(101) }).errors.action
  );
  assert.ok(
    validateAuditListQuery({ batchId: 'x'.repeat(101) }).errors.batchId
  );
  assert.ok(validateAuditListQuery({ limit: 101 }).errors.limit);
});

test('restore request ownership and four-eyes helpers work', () => {
  const request = {
    status: 'pending',
    requestedBy: { id: ADMIN_ID, username: 'admin' },
  };

  assert.equal(restoreRequestRequesterId(request), ADMIN_ID);
  assert.equal(relationId({ _id: USER_ID }), USER_ID);
  assert.equal(isOwnRestoreRequest(request, ADMIN_ID), true);
  assert.equal(isOwnRestoreRequest(request, USER_ID), false);
  assert.equal(restoreRequestCanDecide(request, ADMIN_ID), false);
  assert.equal(restoreRequestCanDecide(request, USER_ID), true);
  assert.equal(restoreRequestCanCancel(request), true);
  assert.equal(
    restoreRequestCanDecide({ ...request, status: 'approved' }, USER_ID),
    false
  );
  assert.equal(restoreRequestCanCancel({ ...request, status: 'rejected' }), false);

  assert.equal(restoreRequestStatusLabel('pending'), 'Pending');
  assert.equal(resourceTypeLabel('payout_account'), 'Payout account');
  assert.equal(resourceTypeLabel('announcement'), 'Announcement');
  assert.equal(resourceTypeLabel('deposit_schedule'), 'Deposit schedule');
  assert.equal(shortId(RECORD_ID, 6), RECORD_ID.slice(-6).toUpperCase());
});

test('deleted resource presentation helpers handle each record type', () => {
  const user = {
    id: USER_ID,
    username: 'tendai',
    email: 't@example.com',
    role: 'guide',
    active: true,
  };
  assert.equal(deletedResourceTitle('user', user), 'tendai');
  assert.equal(deletedResourceSubtitle('user', user), 't@example.com');
  assert.deepEqual(deletedResourceSummary('user', user), [
    { label: 'Username', value: 'tendai' },
    { label: 'Email', value: 't@example.com' },
    { label: 'Role', value: 'guide' },
    { label: 'Active', value: 'Yes' },
  ]);

  const profile = {
    id: RECORD_ID,
    personal_info: { firstName: 'Tendai', lastName: 'Moyo', age: 31 },
    user: USER_ID,
    profile_status: true,
  };
  assert.equal(deletedResourceTitle('profile', profile), 'Tendai Moyo');
  assert.equal(deletedResourceSummary('profile', profile)[3].value, USER_ID);

  const attraction = {
    id: RECORD_ID,
    attractionName: 'Great Zimbabwe',
    category: 'History',
    destination: USER_ID,
  };
  assert.equal(deletedResourceTitle('attraction', attraction), 'Great Zimbabwe');
  assert.equal(deletedResourceSubtitle('attraction', attraction), 'History');

  assert.equal(
    deletedResourceTitle('tour', { id: RECORD_ID, name: 'Falls Safari' }),
    'Falls Safari'
  );
  assert.equal(
    deletedResourceTitle('destination', { id: RECORD_ID, name: 'Harare' }),
    'Harare'
  );
  assert.match(
    deletedResourceTitle('review', {
      id: RECORD_ID,
      review: 'A very long review '.repeat(8),
    }),
    /…$/
  );
  assert.equal(
    deletedResourceSubtitle('review', {
      rating: 4,
      status: 'published',
    }),
    '4 / 5 · published'
  );
  assert.deepEqual(deletedResourceSummary('tour', {}), []);
});

test('recovery resource links point to the right admin screens', () => {
  assert.equal(
    restoreRequestResourceHref({
      status: 'pending',
      resourceType: 'destination',
      resourceId: RECORD_ID,
    }),
    `/recovery/deleted/destination/${RECORD_ID}`
  );
  assert.equal(
    restoreRequestResourceHref({
      status: 'approved',
      resourceType: 'destination',
      resourceId: RECORD_ID,
    }),
    `/content/destinations/${RECORD_ID}`
  );
  assert.equal(
    restoreRequestResourceHref({
      status: 'approved',
      resourceType: 'profile',
      resourceId: RECORD_ID,
    }),
    null
  );

  assert.equal(
    auditResourceHref({ resourceType: 'payment', resourceId: RECORD_ID }),
    `/finance/payments/${RECORD_ID}`
  );
  assert.equal(
    auditResourceHref({ resourceType: 'review_report', resourceId: RECORD_ID }),
    '/reviews/reports'
  );
  assert.equal(
    auditResourceHref({ resourceType: 'session', resourceId: RECORD_ID }),
    null
  );
  assert.ok(AUDIT_ACTIONS.includes('restore.approved'));
  assert.ok(AUDIT_ACTIONS.includes('payout_account.onboarding_started'));
  assert.ok(AUDIT_ACTIONS.includes('announcement.sent'));
  assert.ok(AUDIT_ACTIONS.includes('deposit_schedule.completed'));
  assert.ok(AUDIT_ACTIONS.includes('security.mfa_enabled'));
  assert.ok(formatRecoveryDateTime('2026-12-17T12:00:00.000Z'));
});

test('audit taxonomy includes the p8-p14 resource types and actions', () => {
  for (const type of [
    'saved_report_view',
    'gift_card_order',
    'gift_card_order_reversal',
    'gift_card_order_exception',
    'invoice_share_link',
  ]) {
    assert.ok(AUDIT_RESOURCE_TYPES.includes(type), `${type} resource type`);
    assert.ok(AUDIT_FILTER_RESOURCE_TYPES.includes(type), `${type} filter`);
    assert.notEqual(resourceTypeLabel(type), type);
  }

  for (const action of [
    'report_view.created',
    'report_view.updated',
    'report_view.deleted',
    'support.ticket_priority_changed',
    'gift_card.order_created',
    'gift_card.order_failed',
    'gift_card.order_fulfilled',
    'gift_card.reversal_recorded',
    'gift_card.exception_recorded',
    'gift_card.exception_resolved',
    'invoice.share_created',
    'invoice.share_revoked',
  ]) {
    assert.ok(AUDIT_ACTIONS.includes(action), action);
  }
});

test('the audit filter list mirrors the full resource taxonomy', () => {
  assert.deepEqual(
    [...AUDIT_FILTER_RESOURCE_TYPES].sort(),
    [...AUDIT_RESOURCE_TYPES].sort()
  );

  const result = validateAuditListQuery({ resourceType: 'invoice_share_link' });
  assert.equal(result.valid, true);
  assert.equal(result.value.resourceType, 'invoice_share_link');
});

test('media assets link to the media library page', () => {
  assert.equal(
    auditResourceHref({ resourceType: 'media_asset', resourceId: RECORD_ID }),
    '/media'
  );
});
