import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CREDIT_NOTE_STATUSES,
  EMPTY_ISSUE_INVOICE_FORM,
  INVOICE_CURRENCIES,
  INVOICE_LINE_KINDS,
  INVOICE_MAX_PAGE_SIZE,
  INVOICE_PAGE_SIZE,
  INVOICE_STATUSES,
  buildInvoiceListQuery,
  creditNoteStatusLabel,
  creditNoteStatusTone,
  formatInvoiceDate,
  formatInvoiceMoney,
  invoiceCreditableMinor,
  invoiceErrorMessage,
  invoiceLineKindLabel,
  invoiceStatusLabel,
  invoiceStatusTone,
  invoiceUserLabel,
  isInvoiceId,
  normalizeCreditNote,
  normalizeInvoice,
  validateCreditNoteInput,
  validateInvoiceListQuery,
  validateIssueInvoiceInput,
  validateVoidInvoiceInput,
} from '../../lib/invoices.js';

const BOOKING_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);
const INVOICE_ID = 'c'.repeat(24);
const CREDIT_NOTE_ID = 'd'.repeat(24);

test('invoice list validation applies defaults and mirrors the API filters', () => {
  const defaults = validateInvoiceListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: INVOICE_PAGE_SIZE,
  });
  assert.equal(INVOICE_PAGE_SIZE, 25);
  assert.equal(INVOICE_MAX_PAGE_SIZE, 100);
  assert.deepEqual(INVOICE_CURRENCIES, ['USD', 'ZiG']);
  assert.deepEqual(INVOICE_STATUSES, [
    'issued',
    'partially_credited',
    'credited',
    'paid',
    'void',
  ]);

  const filters = validateInvoiceListQuery({
    status: 'paid',
    currency: 'USD',
    booking: ` ${BOOKING_ID} `,
    user: ` ${USER_ID} `,
    page: '2',
    limit: '100',
  });

  assert.equal(filters.valid, true);
  assert.deepEqual(filters.value, {
    status: 'paid',
    currency: 'USD',
    booking: BOOKING_ID,
    user: USER_ID,
    page: 2,
    limit: 100,
  });

  const params = new URLSearchParams(buildInvoiceListQuery(filters.value));

  assert.equal(params.get('status'), 'paid');
  assert.equal(params.get('currency'), 'USD');
  assert.equal(params.get('booking'), BOOKING_ID);
  assert.equal(params.get('user'), USER_ID);
  assert.equal(params.get('page'), '2');
  assert.equal(params.get('limit'), '100');

  const defaultsQuery = new URLSearchParams(buildInvoiceListQuery({}));

  assert.equal(defaultsQuery.get('page'), '1');
  assert.equal(defaultsQuery.get('limit'), String(INVOICE_PAGE_SIZE));
  assert.equal(defaultsQuery.has('status'), false);
  assert.equal(defaultsQuery.has('currency'), false);
  assert.equal(defaultsQuery.has('booking'), false);
  assert.equal(defaultsQuery.has('user'), false);

  const blankFilters = new URLSearchParams(
    buildInvoiceListQuery({
      status: '',
      currency: '',
      booking: '',
      user: '',
      page: 1,
      limit: 25,
    })
  );

  assert.equal(blankFilters.has('status'), false);
});

test('invoice list validation rejects malformed and out-of-range filters', () => {
  const cases = [
    [{ status: 'archived' }, 'status'],
    [{ currency: 'EUR' }, 'currency'],
    [{ booking: 'not-an-id' }, 'booking'],
    [{ booking: 'a'.repeat(23) }, 'booking'],
    [{ user: 'not-an-id' }, 'user'],
    [{ page: '0' }, 'page'],
    [{ page: '1.5' }, 'page'],
    [{ limit: '0' }, 'limit'],
    [{ limit: '101' }, 'limit'],
    [{ limit: 'ten' }, 'limit'],
  ];

  for (const [input, key] of cases) {
    const result = validateInvoiceListQuery(input);

    assert.equal(result.valid, false, JSON.stringify(input));
    assert.ok(result.errors[key], `${key} should have an error`);
  }
});

test('issue invoice validation requires a booking id and normalises due dates', () => {
  assert.deepEqual(EMPTY_ISSUE_INVOICE_FORM, { bookingId: '', dueAt: '' });

  const trimmed = validateIssueInvoiceInput({
    bookingId: `  ${BOOKING_ID}  `,
  });

  assert.equal(trimmed.valid, true);
  assert.deepEqual(trimmed.value, { bookingId: BOOKING_ID });

  const local = validateIssueInvoiceInput({
    bookingId: BOOKING_ID,
    dueAt: '2026-12-01T10:00',
  });

  assert.equal(local.valid, true);
  assert.equal(local.value.dueAt, new Date('2026-12-01T10:00').toISOString());

  const fullIso = validateIssueInvoiceInput({
    bookingId: BOOKING_ID,
    dueAt: '2026-12-01T10:00:00.000Z',
  });

  assert.equal(fullIso.valid, true);
  assert.equal(fullIso.value.dueAt, '2026-12-01T10:00:00.000Z');

  const dateObject = validateIssueInvoiceInput({
    bookingId: BOOKING_ID,
    dueAt: new Date('2026-12-01T10:00:00.000Z'),
  });

  assert.equal(dateObject.valid, true);
  assert.equal(dateObject.value.dueAt, '2026-12-01T10:00:00.000Z');

  const blankDue = validateIssueInvoiceInput({
    bookingId: BOOKING_ID,
    dueAt: '   ',
  });

  assert.equal(blankDue.valid, true);
  assert.equal('dueAt' in blankDue.value, false);

  for (const bookingId of ['', '   ', 'nope', 'a'.repeat(23), 42, null]) {
    const result = validateIssueInvoiceInput({ bookingId });

    assert.equal(result.valid, false);
    assert.ok(result.errors.bookingId);
    assert.equal('bookingId' in result.value, false);
  }

  for (const dueAt of [
    'not-a-date',
    '2026-13-40',
    'tomorrow',
    '2026-02-31T10:00',
    '2026-02-30',
    42,
    {},
  ]) {
    const result = validateIssueInvoiceInput({ bookingId: BOOKING_ID, dueAt });

    assert.equal(result.valid, false);
    assert.ok(result.errors.dueAt, JSON.stringify(dueAt));
  }
});

test('void invoice reason is optional, trimmed and bounded to 500 characters', () => {
  assert.deepEqual(validateVoidInvoiceInput({}).value, { reason: null });
  assert.deepEqual(validateVoidInvoiceInput({ reason: null }).value, {
    reason: null,
  });
  assert.deepEqual(validateVoidInvoiceInput({ reason: '   ' }).value, {
    reason: null,
  });
  assert.deepEqual(validateVoidInvoiceInput({ reason: '  Duplicate  ' }).value, {
    reason: 'Duplicate',
  });

  const max = validateVoidInvoiceInput({ reason: 'x'.repeat(500) });

  assert.equal(max.valid, true);
  assert.equal(max.value.reason.length, 500);

  const tooLong = validateVoidInvoiceInput({ reason: 'x'.repeat(501) });

  assert.equal(tooLong.valid, false);
  assert.ok(tooLong.errors.reason);

  const notText = validateVoidInvoiceInput({ reason: 42 });

  assert.equal(notText.valid, false);
  assert.ok(notText.errors.reason);
});

test('credit-note validation enforces whole positive minor units, reason and balance', () => {
  const valid = validateCreditNoteInput(
    { amountMinor: ' 500 ', reason: '  Partial refund  ' },
    { availableMinor: 500 }
  );

  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, { amountMinor: 500, reason: 'Partial refund' });

  assert.equal(
    validateCreditNoteInput(
      { amountMinor: 1, reason: 'Goodwill' },
      { availableMinor: 1 }
    ).valid,
    true
  );

  for (const amountMinor of [
    '',
    '   ',
    '0',
    '-5',
    '1.5',
    '12abc',
    '1e3',
    null,
    undefined,
    true,
  ]) {
    const result = validateCreditNoteInput({
      amountMinor,
      reason: 'Refund',
    });

    assert.equal(result.valid, false, JSON.stringify(amountMinor));
    assert.ok(result.errors.amountMinor, JSON.stringify(amountMinor));
  }

  for (const reason of ['', '   ', null, undefined, 42]) {
    const result = validateCreditNoteInput({ amountMinor: 100, reason });

    assert.equal(result.valid, false, JSON.stringify(reason));
    assert.ok(result.errors.reason, JSON.stringify(reason));
  }

  const tooLong = validateCreditNoteInput({
    amountMinor: 100,
    reason: 'x'.repeat(501),
  });

  assert.equal(tooLong.valid, false);
  assert.ok(tooLong.errors.reason);

  assert.equal(
    validateCreditNoteInput({
      amountMinor: 100,
      reason: 'x'.repeat(500),
    }).valid,
    true
  );

  const over = validateCreditNoteInput(
    { amountMinor: 501, reason: 'Too much' },
    { availableMinor: 500 }
  );

  assert.equal(over.valid, false);
  assert.match(over.errors.amountMinor, /500 minor units/);

  assert.equal(
    validateCreditNoteInput(
      { amountMinor: 500, reason: 'Exactly the balance' },
      { availableMinor: 500 }
    ).valid,
    true
  );

  const noBalance = validateCreditNoteInput(
    { amountMinor: 1, reason: 'Nothing left' },
    { availableMinor: 0 }
  );

  assert.equal(noBalance.valid, false);
  assert.match(noBalance.errors.amountMinor, /no remaining balance/);

  // The server wrapper has no available balance: the API is the authority.
  assert.equal(
    validateCreditNoteInput({ amountMinor: 999999, reason: 'No local cap' })
      .valid,
    true
  );
});

test('creditable balance and money helpers treat minor units consistently', () => {
  assert.equal(invoiceCreditableMinor({ totalMinor: 10000, creditedMinor: 2500 }), 7500);
  assert.equal(invoiceCreditableMinor({ totalMinor: 10000 }), 10000);
  assert.equal(
    invoiceCreditableMinor({ totalMinor: 10000, creditedMinor: 12000 }),
    0
  );
  assert.equal(invoiceCreditableMinor({ totalMinor: '10000', creditedMinor: '2500' }), 7500);
  assert.equal(invoiceCreditableMinor(null), 0);
  assert.equal(invoiceCreditableMinor({}), 0);

  assert.equal(formatInvoiceMoney(2500, 'USD'), '$25.00');
  assert.equal(formatInvoiceMoney(2500, 'ZiG'), 'ZiG 25.00');
  assert.equal(formatInvoiceMoney(-2000, 'USD'), '-$20.00');
  assert.equal(formatInvoiceMoney(null, 'USD'), '');
  assert.equal(formatInvoiceMoney(undefined, 'USD'), '');

  assert.equal(formatInvoiceDate('2026-12-01T10:00:00.000Z').includes('2026'), true);
  assert.equal(formatInvoiceDate(null), '');
  assert.equal(formatInvoiceDate('not-a-date'), '');
});

test('normalizeInvoice accepts serialized and raw mongoose documents', () => {
  const raw = {
    _id: INVOICE_ID,
    invoiceNumber: 'INV-20261201-ABCDEF01',
    booking: {
      _id: BOOKING_ID,
      status: 'confirmed',
      paymentStatus: 'paid',
      departureDate: new Date('2026-12-20T00:00:00.000Z'),
      totalPriceMinor: '100000',
      currency: 'USD',
    },
    user: { _id: USER_ID, username: 'jane', email: 'jane@example.com' },
    currency: 'ZiG',
    status: 'partially_credited',
    subtotalMinor: '12000',
    discountMinor: 2000,
    totalMinor: '10000',
    amountPaidMinor: '1000',
    creditedMinor: '2000',
    balanceMinor: '7000',
    lines: [
      {
        description: 'Tour booking',
        quantity: '2',
        unitAmountMinor: '6000',
        totalMinor: '12000',
        kind: 'service',
      },
      {
        description: 'Promotional discount',
        quantity: 1,
        unitAmountMinor: -2000,
        totalMinor: -2000,
        kind: 'discount',
      },
      { description: 'Ignored', kind: 'unexpected' },
      null,
    ],
    billingName: '  Jane Doe  ',
    billingEmail: '  JANE@example.com  ',
    dueAt: new Date('2026-12-15T00:00:00.000Z'),
    issuedAt: '2026-12-01T00:00:00.000Z',
    paidAt: null,
    voidedAt: undefined,
    voidReason: '   ',
    createdBy: { _id: USER_ID },
    updatedBy: null,
    metadata: { source: 'test' },
    createdAt: undefined,
    updatedAt: undefined,
  };

  const invoice = normalizeInvoice(raw);

  assert.equal(invoice.id, INVOICE_ID);
  assert.equal(invoice.invoiceNumber, 'INV-20261201-ABCDEF01');
  assert.deepEqual(invoice.booking, {
    id: BOOKING_ID,
    status: 'confirmed',
    paymentStatus: 'paid',
    departureDate: '2026-12-20T00:00:00.000Z',
    totalPriceMinor: 100000,
    currency: 'USD',
  });
  assert.deepEqual(invoice.user, {
    id: USER_ID,
    username: 'jane',
    email: 'jane@example.com',
  });
  assert.equal(invoice.currency, 'ZiG');
  assert.equal(invoice.status, 'partially_credited');
  assert.equal(invoice.subtotalMinor, 12000);
  assert.equal(invoice.discountMinor, 2000);
  assert.equal(invoice.totalMinor, 10000);
  assert.equal(invoice.amountPaidMinor, 1000);
  assert.equal(invoice.creditedMinor, 2000);
  assert.equal(invoice.balanceMinor, 7000);
  assert.equal(invoice.lines.length, 3);
  assert.deepEqual(invoice.lines[0], {
    description: 'Tour booking',
    quantity: 2,
    unitAmountMinor: 6000,
    totalMinor: 12000,
    kind: 'service',
  });
  assert.equal(invoice.lines[1].unitAmountMinor, -2000);
  assert.equal(invoice.lines[2].kind, 'service');
  assert.equal(invoice.billingName, 'Jane Doe');
  assert.equal(invoice.billingEmail, 'JANE@example.com');
  assert.equal(invoice.dueAt, '2026-12-15T00:00:00.000Z');
  assert.equal(invoice.issuedAt, '2026-12-01T00:00:00.000Z');
  assert.equal(invoice.paidAt, null);
  assert.equal(invoice.voidedAt, null);
  assert.equal(invoice.voidReason, null);
  assert.equal(invoice.createdBy, USER_ID);
  assert.equal(invoice.updatedBy, null);
  assert.deepEqual(invoice.metadata, { source: 'test' });
  assert.equal(invoice.createdAt, null);
  assert.equal(invoice.updatedAt, null);

  const serialized = normalizeInvoice({
    id: INVOICE_ID,
    invoiceNumber: 'INV-2',
    booking: BOOKING_ID,
    user: USER_ID,
    currency: 'USD',
    status: 'issued',
    subtotalMinor: 5000,
    totalMinor: 5000,
    lines: [],
  });

  assert.equal(serialized.id, INVOICE_ID);
  assert.equal(serialized.booking.id, BOOKING_ID);
  assert.equal(serialized.booking.status, null);
  assert.equal(serialized.user.id, USER_ID);
  assert.equal(serialized.user.username, null);
  assert.equal(serialized.issuedAt, null);
  assert.equal(serialized.dueAt, null);
  assert.equal(serialized.paidAt, null);
  assert.equal(serialized.voidedAt, null);
  assert.deepEqual(serialized.lines, []);
  assert.deepEqual(serialized.metadata, {});

  const empty = normalizeInvoice({});

  assert.equal(empty.id, '');
  assert.equal(empty.booking.id, '');
  assert.equal(empty.user.id, '');
  assert.equal(empty.currency, 'USD');
  assert.equal(empty.status, 'issued');
  assert.equal(empty.balanceMinor, 0);
  assert.deepEqual(empty.lines, []);

  // Normalising an already-normalised invoice is safe.
  const twice = normalizeInvoice(invoice);

  assert.equal(twice.id, invoice.id);
  assert.equal(twice.booking.id, invoice.booking.id);
  assert.equal(twice.booking.status, 'confirmed');
  assert.equal(twice.user.email, 'jane@example.com');
  assert.equal(twice.lines.length, 3);

  // BSON ObjectIds expose a Buffer through `.id`; their hex form must win.
  const objectIdLike = { toHexString: () => USER_ID };
  const links = normalizeInvoice({
    _id: objectIdLike,
    booking: objectIdLike,
    user: { _id: objectIdLike },
    createdBy: objectIdLike,
  });

  assert.equal(links.id, USER_ID);
  assert.equal(links.booking.id, USER_ID);
  assert.equal(links.user.id, USER_ID);
  assert.equal(links.createdBy, USER_ID);
});

test('normalizeCreditNote handles _id/id, dates and status defaults', () => {
  const raw = {
    _id: CREDIT_NOTE_ID,
    creditNoteNumber: 'CN-20261201-ABCDEF01',
    invoice: INVOICE_ID,
    amountMinor: '2500',
    currency: 'ZiG',
    reason: 'Partial refund',
    status: 'issued',
    issuedAt: new Date('2026-12-02T00:00:00.000Z'),
    voidedAt: null,
  };

  const note = normalizeCreditNote(raw);

  assert.equal(note.id, CREDIT_NOTE_ID);
  assert.equal(note.creditNoteNumber, 'CN-20261201-ABCDEF01');
  assert.equal(note.invoiceId, INVOICE_ID);
  assert.equal(note.amountMinor, 2500);
  assert.equal(note.currency, 'ZiG');
  assert.equal(note.reason, 'Partial refund');
  assert.equal(note.status, 'issued');
  assert.equal(note.issuedAt, '2026-12-02T00:00:00.000Z');
  assert.equal(note.voidedAt, null);

  const serialized = normalizeCreditNote({
    id: CREDIT_NOTE_ID,
    status: 'void',
    voidedAt: '2026-12-03T00:00:00.000Z',
    currency: 'USD',
  });

  assert.equal(serialized.id, CREDIT_NOTE_ID);
  assert.equal(serialized.status, 'void');
  assert.equal(serialized.voidedAt, '2026-12-03T00:00:00.000Z');
  assert.equal(serialized.issuedAt, null);
  assert.equal(serialized.reason, '');
  assert.equal(serialized.amountMinor, 0);

  const fallback = normalizeCreditNote({});

  assert.equal(fallback.id, '');
  assert.equal(fallback.status, 'issued');
  assert.equal(fallback.currency, 'USD');
  assert.equal(fallback.invoiceId, null);
});

test('status labels, tones and invoice user labels drive consistent UI copy', () => {
  for (const status of INVOICE_STATUSES) {
    assert.ok(invoiceStatusLabel(status));
    assert.ok(invoiceStatusTone(status));
  }

  assert.equal(invoiceStatusLabel('issued'), 'Issued');
  assert.equal(invoiceStatusLabel('partially_credited'), 'Partially credited');
  assert.equal(invoiceStatusLabel('credited'), 'Credited');
  assert.equal(invoiceStatusLabel('paid'), 'Paid');
  assert.equal(invoiceStatusLabel('void'), 'Void');
  assert.equal(invoiceStatusTone('paid'), 'positive');
  assert.equal(invoiceStatusTone('void'), 'danger');
  assert.equal(invoiceStatusTone('partially_credited'), 'warning');
  assert.equal(invoiceStatusTone('unknown'), 'neutral');
  assert.equal(invoiceStatusLabel('unknown'), 'unknown');
  assert.equal(invoiceStatusLabel(null), 'Invoice');

  assert.deepEqual(CREDIT_NOTE_STATUSES, ['issued', 'void']);
  assert.equal(creditNoteStatusLabel('issued'), 'Issued');
  assert.equal(creditNoteStatusLabel('void'), 'Void');
  assert.equal(creditNoteStatusTone('issued'), 'positive');
  assert.equal(creditNoteStatusTone('void'), 'danger');
  assert.equal(creditNoteStatusTone('other'), 'neutral');

  for (const kind of INVOICE_LINE_KINDS) {
    assert.ok(invoiceLineKindLabel(kind));
  }
  assert.equal(invoiceLineKindLabel('service'), 'Service');
  assert.equal(invoiceLineKindLabel('discount'), 'Discount');
  assert.equal(invoiceLineKindLabel('adjustment'), 'Adjustment');

  assert.equal(
    invoiceUserLabel({
      user: { id: USER_ID, username: 'jane', email: 'jane@example.com' },
    }),
    'jane'
  );
  assert.equal(
    invoiceUserLabel({ user: { id: USER_ID, email: 'jane@example.com' } }),
    'jane@example.com'
  );
  assert.equal(
    invoiceUserLabel({ user: { id: USER_ID } }),
    `User ${USER_ID.slice(-8).toUpperCase()}`
  );
  assert.equal(invoiceUserLabel({}), '');
});

test('error copy covers every canonical invoice failure and keeps fallbacks', () => {
  const codes = [
    'INVOICE_NOT_FOUND',
    'INVOICE_HAS_PAYMENTS',
    'INVOICE_VOID',
    'CREDIT_NOTE_EXCEEDS_INVOICE',
    'BOOKING_NOT_FOUND',
    'INVOICE_ALREADY_EXISTS',
    'INVOICE_DUE_DATE_INVALID',
    'VALIDATION_ERROR',
    'PERMISSION_DENIED',
  ];

  for (const code of codes) {
    const message = invoiceErrorMessage(code);

    assert.ok(message, code);
    assert.notEqual(message, code, `${code} should have friendly copy`);
  }

  assert.match(invoiceErrorMessage('INVOICE_NOT_FOUND'), /no longer exists/i);
  assert.match(invoiceErrorMessage('INVOICE_HAS_PAYMENTS'), /payments or credit notes/i);
  assert.match(invoiceErrorMessage('INVOICE_VOID'), /void invoice cannot be credited/i);
  assert.match(invoiceErrorMessage('CREDIT_NOTE_EXCEEDS_INVOICE'), /exceeds/i);
  assert.match(invoiceErrorMessage('BOOKING_NOT_FOUND'), /booking/i);
  assert.match(invoiceErrorMessage('INVOICE_ALREADY_EXISTS'), /active invoice/i);
  assert.match(invoiceErrorMessage('INVOICE_DUE_DATE_INVALID'), /due date/i);
  assert.match(invoiceErrorMessage('PERMISSION_DENIED'), /permission/i);

  assert.equal(
    invoiceErrorMessage('SOMETHING_ELSE', 'Custom fallback'),
    'Custom fallback'
  );
  assert.equal(
    invoiceErrorMessage('SOMETHING_ELSE'),
    'We could not complete that invoice change. Please try again.'
  );

  assert.equal(isInvoiceId(INVOICE_ID), true);
  assert.equal(isInvoiceId(INVOICE_ID.toUpperCase()), true);
  assert.equal(isInvoiceId('nope'), false);
  assert.equal(isInvoiceId('a'.repeat(23)), false);
  assert.equal(isInvoiceId(null), false);
  assert.equal(isInvoiceId(42), false);
});
