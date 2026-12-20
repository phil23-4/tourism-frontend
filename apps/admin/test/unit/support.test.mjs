import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SUPPORT_CATEGORIES,
  SUPPORT_CATEGORY_LABELS,
  SUPPORT_ERROR_MESSAGES,
  SUPPORT_PRIORITIES,
  SUPPORT_PRIORITY_LABELS,
  SUPPORT_RELOAD_ERROR_CODES,
  SUPPORT_SOURCES,
  SUPPORT_SOURCE_LABELS,
  SUPPORT_STATUSES,
  SUPPORT_STATUS_LABELS,
  SUPPORT_STATUS_TRANSITIONS,
  allowedSupportStatusTransitions,
  canSupportTransitionStatus,
  formatSupportDateTime,
  isSupportReloadError,
  supportCategoryLabel,
  supportErrorMessage,
  supportMessageAuthorName,
  supportPriorityLabel,
  supportPriorityTone,
  supportStatusLabel,
  supportStatusTone,
  supportTicketReference,
  validateSupportListQuery,
  validateSupportReplyInput,
  validateSupportUpdateInput,
} from '../../lib/support.js';

const ASSIGNEE_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);
const BOOKING_ID = 'c'.repeat(24);

test('support labels and tones cover every API enum', () => {
  for (const status of SUPPORT_STATUSES) {
    assert.ok(SUPPORT_STATUS_LABELS[status]);
    assert.equal(supportStatusLabel(status), SUPPORT_STATUS_LABELS[status]);
    assert.ok(
      ['positive', 'warning', 'danger', 'neutral'].includes(
        supportStatusTone(status)
      )
    );
  }

  for (const category of SUPPORT_CATEGORIES) {
    assert.ok(SUPPORT_CATEGORY_LABELS[category]);
    assert.equal(supportCategoryLabel(category), SUPPORT_CATEGORY_LABELS[category]);
  }

  for (const priority of SUPPORT_PRIORITIES) {
    assert.ok(SUPPORT_PRIORITY_LABELS[priority]);
    assert.equal(supportPriorityLabel(priority), SUPPORT_PRIORITY_LABELS[priority]);
    assert.ok(
      ['positive', 'warning', 'danger', 'neutral'].includes(
        supportPriorityTone(priority)
      )
    );
  }

  for (const source of SUPPORT_SOURCES) {
    assert.ok(SUPPORT_SOURCE_LABELS[source]);
  }

  assert.equal(supportStatusLabel('mystery'), 'mystery');
  assert.equal(supportStatusTone('mystery'), 'neutral');
  assert.equal(supportPriorityTone('mystery'), 'neutral');
  assert.equal(supportCategoryLabel(''), 'Other');
});

test('status transitions mirror the API workflow table', () => {
  assert.deepEqual(SUPPORT_STATUS_TRANSITIONS, {
    new: ['open', 'pending', 'resolved', 'closed'],
    open: ['pending', 'resolved', 'closed'],
    pending: ['open', 'resolved', 'closed'],
    resolved: ['open', 'pending', 'closed'],
    closed: [],
  });
  assert.equal(Object.isFrozen(SUPPORT_STATUS_TRANSITIONS), true);
  assert.equal(Object.isFrozen(SUPPORT_STATUS_TRANSITIONS.new), true);

  const next = allowedSupportStatusTransitions('new');
  assert.deepEqual(next, ['open', 'pending', 'resolved', 'closed']);
  next.push('open');
  assert.deepEqual(SUPPORT_STATUS_TRANSITIONS.new, [
    'open',
    'pending',
    'resolved',
    'closed',
  ]);

  assert.deepEqual(allowedSupportStatusTransitions('closed'), []);
  assert.deepEqual(allowedSupportStatusTransitions('missing'), []);
  assert.equal(canSupportTransitionStatus('resolved', 'pending'), true);
  assert.equal(canSupportTransitionStatus('closed', 'open'), false);
  assert.equal(canSupportTransitionStatus('open', 'new'), false);
  assert.equal(canSupportTransitionStatus('new', 'new'), false);
});

test('validateSupportListQuery accepts every filter and applies pagination defaults', () => {
  const empty = validateSupportListQuery({});
  assert.equal(empty.valid, true);
  assert.deepEqual(empty.errors, {});
  assert.deepEqual(empty.value, { page: 1, limit: 25 });

  assert.deepEqual(validateSupportListQuery({ status: '', page: '', limit: '' }).value, {
    page: 1,
    limit: 25,
  });

  const full = validateSupportListQuery({
    status: 'open',
    category: 'booking',
    priority: 'high',
    source: 'contact',
    assignee: ASSIGNEE_ID,
    user: USER_ID,
    booking: BOOKING_ID,
    email: '  Person@Example.com ',
    from: '2026-01-01',
    to: '2026-02-01T12:00:00Z',
    page: '3',
    limit: '100',
  });

  assert.equal(full.valid, true);
  assert.deepEqual(full.value, {
    status: 'open',
    category: 'booking',
    priority: 'high',
    source: 'contact',
    assignee: ASSIGNEE_ID,
    user: USER_ID,
    booking: BOOKING_ID,
    email: 'person@example.com',
    from: '2026-01-01',
    to: '2026-02-01T12:00:00Z',
    page: 3,
    limit: 100,
  });

  const fromArray = validateSupportListQuery({
    status: ['open', 'closed'],
    page: ['2'],
  });
  assert.equal(fromArray.valid, true);
  assert.equal(fromArray.value.status, 'open');
  assert.equal(fromArray.value.page, 2);
});

test('validateSupportListQuery rejects invalid filters and pagination', () => {
  const invalid = validateSupportListQuery({
    status: 'sleeping',
    category: 'nope',
    priority: 'extreme',
    source: 'carrier-pigeon',
    assignee: 'not-an-id',
    user: '123',
    booking: 'xyz',
    email: 'not-an-email',
    from: 'not-a-date',
    to: '2026-02-30',
    page: '0',
    limit: '101',
  });

  assert.equal(invalid.valid, false);
  for (const key of [
    'status',
    'category',
    'priority',
    'source',
    'assignee',
    'user',
    'booking',
    'email',
    'from',
    'to',
    'page',
    'limit',
  ]) {
    assert.ok(invalid.errors[key], `expected an error for ${key}`);
  }

  assert.equal(validateSupportListQuery({ assignee: 'A'.repeat(24) }).valid, true);
  assert.equal(validateSupportListQuery({ limit: '0' }).valid, false);
  assert.equal(validateSupportListQuery({ limit: 'abc' }).valid, false);
  assert.equal(validateSupportListQuery({ page: '1.5' }).valid, false);
  assert.equal(validateSupportListQuery({ page: '-1' }).valid, false);
  assert.equal(validateSupportListQuery({ email: 'a@b' }).valid, false);
  assert.equal(validateSupportListQuery({ email: 'a'.repeat(250) + '@b.co' }).valid, false);
  assert.equal(
    validateSupportListQuery({ from: '2026-02-01', to: '2026-01-01' }).valid,
    false
  );
  const equal = validateSupportListQuery({
    from: '2026-02-01T00:00:00Z',
    to: '2026-02-01T00:00:00Z',
  });
  assert.equal(equal.valid, false);
  assert.ok(equal.errors.from);
  assert.equal(validateSupportListQuery({ from: '2026-13-01' }).valid, false);
  assert.equal(validateSupportListQuery({ to: '2026-01-01T25:00:00Z' }).valid, false);
});

test('validateSupportReplyInput trims, bounds and forwards optional subjects', () => {
  const ok = validateSupportReplyInput({
    body: '  Hello\nworld  ',
    subject: '  Re: Booking question  ',
  });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.value, {
    body: 'Hello\nworld',
    subject: 'Re: Booking question',
  });

  assert.deepEqual(validateSupportReplyInput({ body: 'Hi' }).value, {
    body: 'Hi',
  });
  assert.deepEqual(validateSupportReplyInput({ body: 'Hi', subject: '   ' }).value, {
    body: 'Hi',
  });
  assert.deepEqual(validateSupportReplyInput({ body: 'Hi', subject: null }).value, {
    body: 'Hi',
    subject: null,
  });

  assert.equal(validateSupportReplyInput({ body: '   ' }).valid, false);
  assert.ok(validateSupportReplyInput({ body: '   ' }).errors.body);
  assert.equal(validateSupportReplyInput({}).valid, false);
  assert.ok(validateSupportReplyInput({ body: 'a'.repeat(50001) }).errors.body);
  assert.equal(validateSupportReplyInput({ body: 'a'.repeat(50000) }).valid, true);
  assert.ok(
    validateSupportReplyInput({ body: 'Hi', subject: 'a'.repeat(301) }).errors
      .subject
  );
  assert.equal(
    validateSupportReplyInput({ body: 'Hi', subject: 'a'.repeat(300) }).valid,
    true
  );
  assert.ok(validateSupportReplyInput({ body: 'Hi', subject: 42 }).errors.subject);
});

test('validateSupportUpdateInput allows only workflow keys and accepts null assignee', () => {
  const status = validateSupportUpdateInput({
    status: 'open',
    expectedStatus: 'new',
  });
  assert.equal(status.valid, true);
  assert.deepEqual(status.value, {
    status: 'open',
    expectedStatus: 'new',
  });

  const unassign = validateSupportUpdateInput({ assigneeId: null });
  assert.equal(unassign.valid, true);
  assert.deepEqual(unassign.value, { assigneeId: null });

  assert.equal(
    validateSupportUpdateInput({ assigneeId: ASSIGNEE_ID, expectedStatus: 'open' })
      .valid,
    true
  );
  assert.equal(validateSupportUpdateInput({ priority: 'urgent' }).valid, true);
  assert.equal(validateSupportUpdateInput({ expectedStatus: 'new' }).valid, true);

  assert.equal(validateSupportUpdateInput({}).valid, false);
  assert.ok(validateSupportUpdateInput({}).errors.form);
  assert.equal(validateSupportUpdateInput(null).valid, false);
  assert.equal(validateSupportUpdateInput([]).valid, false);

  const unknown = validateSupportUpdateInput({
    status: 'open',
    subject: 'Nope',
  });
  assert.equal(unknown.valid, false);
  assert.ok(unknown.errors.subject);
  assert.deepEqual(unknown.value, { status: 'open' });

  const onlyUnknown = validateSupportUpdateInput({ subject: 'Nope' });
  assert.equal(onlyUnknown.valid, false);
  assert.ok(onlyUnknown.errors.subject);
  assert.ok(onlyUnknown.errors.form);

  assert.equal(validateSupportUpdateInput({ status: 'bogus' }).valid, false);
  assert.ok(validateSupportUpdateInput({ expectedStatus: 'bogus' }).errors.expectedStatus);
  assert.equal(validateSupportUpdateInput({ priority: 'bogus' }).valid, false);
  assert.equal(validateSupportUpdateInput({ assigneeId: 'nope' }).valid, false);
  assert.equal(validateSupportUpdateInput({ assigneeId: 12 }).valid, false);
});

test('support error copy maps every workflow error code', () => {
  const codes = [
    'SUPPORT_TICKET_STALE',
    'SUPPORT_STATUS_TRANSITION_INVALID',
    'SUPPORT_ASSIGNEE_INVALID',
    'SUPPORT_ASSIGNEE_NOT_FOUND',
    'SUPPORT_TICKET_CLOSED',
    'SUPPORT_RECIPIENT_EMAIL_REQUIRED',
    'SUPPORT_TICKET_NOT_FOUND',
  ];

  for (const code of codes) {
    assert.ok(SUPPORT_ERROR_MESSAGES[code]);
    assert.equal(
      supportErrorMessage({ errorCode: code, message: 'raw upstream' }),
      SUPPORT_ERROR_MESSAGES[code]
    );
    assert.equal(supportErrorMessage(code), SUPPORT_ERROR_MESSAGES[code]);
  }

  assert.equal(
    supportErrorMessage({ message: 'Upstream explanation' }, 'Fallback'),
    'Upstream explanation'
  );
  assert.equal(supportErrorMessage({}, 'Fallback'), 'Fallback');
  assert.equal(supportErrorMessage(null, 'Fallback'), 'Fallback');

  for (const code of SUPPORT_RELOAD_ERROR_CODES) {
    assert.equal(isSupportReloadError({ errorCode: code }), true);
    assert.equal(isSupportReloadError(code), true);
  }

  assert.equal(isSupportReloadError({ errorCode: 'SUPPORT_TICKET_CLOSED' }), false);
  assert.equal(isSupportReloadError({ errorCode: 'SUPPORT_ASSIGNEE_INVALID' }), false);
  assert.equal(isSupportReloadError(null), false);
});

test('support display helpers stay defensive with partial API rows', () => {
  assert.equal(formatSupportDateTime(''), '');
  assert.equal(formatSupportDateTime('not-a-date'), '');
  assert.match(formatSupportDateTime('2026-06-15T12:00:00.000Z'), /2026/);

  assert.equal(supportTicketReference({ reference: 'SUP-1001' }), 'SUP-1001');
  assert.match(
    supportTicketReference({ id: '1234567890abcdef12345678' }),
    /^Ticket /
  );
  assert.equal(supportTicketReference(null), 'Support ticket');

  assert.equal(
    supportMessageAuthorName({ author: { username: 'agent-one' } }),
    'agent-one'
  );
  assert.equal(
    supportMessageAuthorName({ author: { email: 'agent@example.com' } }),
    'agent@example.com'
  );
  assert.equal(
    supportMessageAuthorName({ author: null, authorName: 'Imported sender' }),
    'Imported sender'
  );
  assert.equal(
    supportMessageAuthorName({ author: null, direction: 'inbound' }),
    'Requester'
  );
  assert.equal(
    supportMessageAuthorName({ author: null, direction: 'outbound' }),
    'Support agent'
  );
});
