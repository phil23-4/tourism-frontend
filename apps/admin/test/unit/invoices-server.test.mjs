import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  getAdminInvoice,
  issueAdminCreditNote,
  issueAdminInvoice,
  listAdminInvoices,
  voidAdminInvoice,
} from '../../lib/invoices-server.js';

const INVOICE_ID = 'c'.repeat(24);
const OTHER_INVOICE_ID = 'e'.repeat(24);
const BOOKING_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);
const CREDIT_NOTE_ID = 'd'.repeat(24);
const OTHER_CREDIT_NOTE_ID = 'f'.repeat(24);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RAW_INVOICE = {
  _id: INVOICE_ID,
  invoiceNumber: 'INV-20261201-ABCDEF01',
  booking: {
    _id: BOOKING_ID,
    status: 'confirmed',
    paymentStatus: 'paid',
    departureDate: '2026-12-20T00:00:00.000Z',
    totalPriceMinor: 100000,
    currency: 'USD',
  },
  user: { _id: USER_ID, username: 'jane', email: 'jane@example.com' },
  currency: 'USD',
  status: 'partially_credited',
  subtotalMinor: 100000,
  discountMinor: 0,
  totalMinor: 100000,
  amountPaidMinor: 40000,
  creditedMinor: 1000,
  balanceMinor: 59000,
  lines: [
    {
      description: 'Tour booking: Victoria Falls',
      quantity: 2,
      unitAmountMinor: 50000,
      totalMinor: 100000,
      kind: 'service',
    },
  ],
  billingName: 'Jane Doe',
  billingEmail: 'jane@example.com',
  dueAt: '2026-12-15T00:00:00.000Z',
  issuedAt: '2026-12-01T00:00:00.000Z',
  paidAt: null,
  voidedAt: null,
  voidReason: null,
  createdBy: USER_ID,
  updatedBy: USER_ID,
  metadata: {},
};

const RAW_CREDIT_NOTE = {
  _id: CREDIT_NOTE_ID,
  creditNoteNumber: 'CN-20261201-ABCDEF01',
  invoice: INVOICE_ID,
  amountMinor: 1000,
  currency: 'USD',
  reason: 'Partial refund',
  status: 'issued',
  issuedAt: '2026-12-02T00:00:00.000Z',
  voidedAt: null,
};

function createSession(handler) {
  const calls = [];

  return {
    calls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options);
    },
  };
}

function envelope(data) {
  return { ok: true, data: { status: 'success', ...data } };
}

test('listAdminInvoices validates filters before the API and maps the envelope', async () => {
  const session = createSession((path) => {
    assert.ok(path.startsWith('/v1/admin/invoices?'));
    return envelope({
      invoices: {
        results: [
          RAW_INVOICE,
          {
            id: OTHER_INVOICE_ID,
            invoiceNumber: 'INV-2',
            booking: BOOKING_ID,
            user: USER_ID,
            currency: 'ZiG',
            status: 'issued',
            totalMinor: 5000,
          },
        ],
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const result = await listAdminInvoices(session, {
    status: 'paid',
    currency: 'USD',
    booking: ` ${BOOKING_ID} `,
    user: ` ${USER_ID} `,
    page: '2',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/admin/invoices');
  assert.equal(url.searchParams.get('status'), 'paid');
  assert.equal(url.searchParams.get('currency'), 'USD');
  assert.equal(url.searchParams.get('booking'), BOOKING_ID);
  assert.equal(url.searchParams.get('user'), USER_ID);
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
  assert.equal(result.invoices.length, 2);
  assert.equal(result.invoices[0].id, INVOICE_ID);
  assert.equal(result.invoices[0].booking.id, BOOKING_ID);
  assert.equal(result.invoices[0].booking.status, 'confirmed');
  assert.equal(result.invoices[0].user.username, 'jane');
  assert.equal(result.invoices[0].creditedMinor, 1000);
  assert.equal(result.invoices[0].issuedAt, '2026-12-01T00:00:00.000Z');
  assert.equal(result.invoices[1].id, OTHER_INVOICE_ID);
  assert.equal(result.invoices[1].booking.id, BOOKING_ID);
  assert.equal(result.invoices[1].booking.status, null);
  assert.equal(result.invoices[1].user.id, USER_ID);
  assert.equal(result.invoices[1].issuedAt, null);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminInvoices(invalid, { currency: 'EUR' }),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.equal(error.message, 'Choose USD or ZiG');
      assert.ok(error.errors.currency);
      return true;
    }
  );
  assert.equal(invalid.calls.length, 0);

  for (const input of [
    { status: 'archived' },
    { booking: 'nope' },
    { user: 'nope' },
    { page: '0' },
    { limit: '101' },
  ]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => listAdminInvoices(unused, input),
      (error) => error instanceof AdminBffError && error.status === 400
    );
    assert.equal(unused.calls.length, 0);
  }

  const defaults = createSession(() => envelope({ invoices: { results: [] } }));

  const empty = await listAdminInvoices(defaults, {});

  assert.equal(empty.invoices.length, 0);
  assert.equal(empty.page, 1);
  assert.equal(empty.limit, 25);
  assert.equal(empty.totalPages, 0);
  assert.equal(empty.totalResults, 0);
  assert.equal(
    defaults.calls[0].path,
    '/v1/admin/invoices?page=1&limit=25'
  );
});

test('listAdminInvoices rejects malformed success envelopes with a 502', async () => {
  const badPayloads = [
    null,
    {},
    { invoices: { results: [] } },
    { status: 'error', invoices: { results: [] } },
    { status: 'success' },
    { status: 'success', invoices: [] },
    { status: 'success', invoices: {} },
    { status: 'success', invoices: { results: 'nope' } },
    { status: 'success', invoices: { results: [null] } },
    { status: 'success', invoices: { results: [{ invoiceNumber: 'NO-ID' }] } },
  ];

  for (const data of badPayloads) {
    const session = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => listAdminInvoices(session, {}),
      (error) => error instanceof AdminBffError && error.status === 502
    );
  }
});

test('getAdminInvoice validates the id before upstream and normalises detail', async () => {
  const session = createSession((path) => {
    assert.equal(path, `/v1/admin/invoices/${INVOICE_ID}`);
    return envelope({
      invoice: RAW_INVOICE,
      creditNotes: [
        RAW_CREDIT_NOTE,
        {
          _id: OTHER_CREDIT_NOTE_ID,
          creditNoteNumber: 'CN-2',
          amountMinor: '250',
          currency: 'USD',
          reason: 'Goodwill',
          status: 'issued',
          issuedAt: '2026-12-04T00:00:00.000Z',
          voidedAt: null,
        },
      ],
    });
  });

  const result = await getAdminInvoice(session, INVOICE_ID);

  assert.equal(result.invoice.id, INVOICE_ID);
  assert.equal(result.invoice.invoiceNumber, 'INV-20261201-ABCDEF01');
  assert.equal(result.invoice.booking.id, BOOKING_ID);
  assert.equal(result.invoice.booking.status, 'confirmed');
  assert.equal(result.invoice.user.email, 'jane@example.com');
  assert.equal(result.invoice.voidReason, null);
  assert.equal(result.creditNotes.length, 2);
  assert.equal(result.creditNotes[0].id, CREDIT_NOTE_ID);
  assert.equal(result.creditNotes[0].creditNoteNumber, 'CN-20261201-ABCDEF01');
  assert.equal(result.creditNotes[0].amountMinor, 1000);
  assert.equal(result.creditNotes[0].status, 'issued');
  assert.equal(result.creditNotes[0].issuedAt, '2026-12-02T00:00:00.000Z');
  assert.equal(result.creditNotes[1].id, OTHER_CREDIT_NOTE_ID);
  assert.equal(result.creditNotes[1].amountMinor, 250);

  for (const badId of ['nope', '', null, undefined, 'a'.repeat(25), 42]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => getAdminInvoice(unused, badId),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.ok(error.errors.invoiceId);
        return true;
      }
    );
    assert.equal(unused.calls.length, 0);
  }

  const badDetails = [
    {},
    { status: 'success' },
    { status: 'success', invoice: null, creditNotes: [] },
    { status: 'success', invoice: { invoiceNumber: 'NO-ID' }, creditNotes: [] },
    { status: 'success', invoice: RAW_INVOICE },
    { status: 'success', invoice: RAW_INVOICE, creditNotes: 'nope' },
    { status: 'success', invoice: RAW_INVOICE, creditNotes: [null] },
    {
      status: 'success',
      invoice: RAW_INVOICE,
      creditNotes: [{ creditNoteNumber: 'NO-ID' }],
    },
  ];

  for (const data of badDetails) {
    const badSession = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => getAdminInvoice(badSession, INVOICE_ID),
      (error) => error instanceof AdminBffError && error.status === 502
    );
  }

  const apiError = Object.assign(new Error('Invoice not found'), {
    status: 404,
    errorCode: 'INVOICE_NOT_FOUND',
  });
  const failing = createSession(() => {
    throw apiError;
  });

  await assert.rejects(
    () => getAdminInvoice(failing, INVOICE_ID),
    (error) => error === apiError
  );
});

test('issueAdminInvoice validates locally, posts the payload and uses fresh idempotency keys', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/invoices');
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({ invoice: RAW_INVOICE });
  });

  const invoice = await issueAdminInvoice(session, {
    bookingId: ` ${BOOKING_ID} `,
    dueAt: '2026-12-15T10:00',
    unexpected: 'ignored',
  });
  const body = session.calls[0].options.body;

  assert.equal(invoice.id, INVOICE_ID);
  assert.equal(invoice.invoiceNumber, 'INV-20261201-ABCDEF01');
  assert.equal(invoice.booking.id, BOOKING_ID);
  assert.equal(invoice.booking.status, 'confirmed');
  assert.equal(invoice.user.username, 'jane');
  assert.deepEqual(body, {
    bookingId: BOOKING_ID,
    dueAt: new Date('2026-12-15T10:00').toISOString(),
  });
  assert.deepEqual(Object.keys(body).sort(), ['bookingId', 'dueAt']);

  const withoutDue = createSession(() => envelope({ invoice: RAW_INVOICE }));

  await issueAdminInvoice(withoutDue, { bookingId: BOOKING_ID });
  assert.deepEqual(withoutDue.calls[0].options.body, {
    bookingId: BOOKING_ID,
  });

  const keySession = createSession(() => envelope({ invoice: RAW_INVOICE }));

  await issueAdminInvoice(keySession, { bookingId: BOOKING_ID });
  await issueAdminInvoice(keySession, { bookingId: BOOKING_ID });
  assert.match(keySession.calls[0].options.headers['Idempotency-Key'], UUID_PATTERN);
  assert.match(keySession.calls[1].options.headers['Idempotency-Key'], UUID_PATTERN);
  assert.notEqual(
    keySession.calls[0].options.headers['Idempotency-Key'],
    keySession.calls[1].options.headers['Idempotency-Key']
  );

  const invalidCases = [
    [{}, 'bookingId'],
    [{ bookingId: 'nope' }, 'bookingId'],
    [{ bookingId: BOOKING_ID, dueAt: 'not-a-date' }, 'dueAt'],
  ];

  for (const [input, key] of invalidCases) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => issueAdminInvoice(unused, input),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.ok(error.errors[key]);
        return true;
      }
    );
    assert.equal(unused.calls.length, 0);
  }

  const malformed = [
    { status: 'success' },
    { status: 'success', invoice: null },
    { status: 'success', invoice: {} },
    { invoice: RAW_INVOICE },
  ];

  for (const data of malformed) {
    const badSession = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => issueAdminInvoice(badSession, { bookingId: BOOKING_ID }),
      (error) => error instanceof AdminBffError && error.status === 502
    );
  }

  const apiErrors = [
    Object.assign(new Error('Booking not found'), {
      status: 404,
      errorCode: 'BOOKING_NOT_FOUND',
    }),
    Object.assign(new Error('An active invoice already exists for this booking'), {
      status: 409,
      errorCode: 'INVOICE_ALREADY_EXISTS',
    }),
    Object.assign(new Error('Invalid invoice due date'), {
      status: 400,
      errorCode: 'INVOICE_DUE_DATE_INVALID',
    }),
  ];

  for (const apiError of apiErrors) {
    const failing = createSession(() => {
      throw apiError;
    });

    await assert.rejects(
      () => issueAdminInvoice(failing, { bookingId: BOOKING_ID }),
      (error) => error === apiError
    );
  }
});

test('voidAdminInvoice validates the id and reason, posts with a key and returns the invoice', async () => {
  const voided = {
    ...RAW_INVOICE,
    status: 'void',
    voidedAt: '2026-12-05T00:00:00.000Z',
    voidReason: 'Duplicate',
  };
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/invoices/${INVOICE_ID}/void`);
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({ invoice: voided });
  });

  const invoice = await voidAdminInvoice(session, INVOICE_ID, {
    reason: '  Duplicate  ',
    unexpected: 'ignored',
  });

  assert.deepEqual(session.calls[0].options.body, { reason: 'Duplicate' });
  assert.equal(invoice.id, INVOICE_ID);
  assert.equal(invoice.status, 'void');
  assert.equal(invoice.voidReason, 'Duplicate');
  assert.equal(invoice.voidedAt, '2026-12-05T00:00:00.000Z');

  const noReason = createSession(() => envelope({ invoice: voided }));

  await voidAdminInvoice(noReason, INVOICE_ID, {});
  assert.deepEqual(noReason.calls[0].options.body, { reason: null });

  const keySession = createSession(() => envelope({ invoice: voided }));

  await voidAdminInvoice(keySession, INVOICE_ID, {});
  await voidAdminInvoice(keySession, INVOICE_ID, {});
  assert.notEqual(
    keySession.calls[0].options.headers['Idempotency-Key'],
    keySession.calls[1].options.headers['Idempotency-Key']
  );

  const unused = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => voidAdminInvoice(unused, 'nope', { reason: 'x'.repeat(501) }),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.invoiceId);
      return true;
    }
  );
  assert.equal(unused.calls.length, 0);

  for (const reason of ['x'.repeat(501), 42]) {
    const invalid = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => voidAdminInvoice(invalid, INVOICE_ID, { reason }),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.ok(error.errors.reason);
        return true;
      }
    );
    assert.equal(invalid.calls.length, 0);
  }

  const missing = createSession(() => envelope({ invoice: null }));

  await assert.rejects(
    () => voidAdminInvoice(missing, INVOICE_ID, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const apiError = Object.assign(
    new Error('An invoice with payments or credits cannot be voided'),
    { status: 409, errorCode: 'INVOICE_HAS_PAYMENTS' }
  );
  const failing = createSession(() => {
    throw apiError;
  });

  await assert.rejects(
    () => voidAdminInvoice(failing, INVOICE_ID, {}),
    (error) => error === apiError
  );

  const notFound = Object.assign(new Error('Invoice not found'), {
    status: 404,
    errorCode: 'INVOICE_NOT_FOUND',
  });
  const missingUpstream = createSession(() => {
    throw notFound;
  });

  await assert.rejects(
    () => voidAdminInvoice(missingUpstream, INVOICE_ID, {}),
    (error) => error === notFound
  );
});

test('issueAdminCreditNote validates before upstream, posts amount and reason and returns both entities', async () => {
  const updatedInvoice = {
    ...RAW_INVOICE,
    creditedMinor: 2000,
    balanceMinor: 58000,
  };
  const session = createSession((path, options) => {
    assert.equal(
      path,
      `/v1/admin/invoices/${INVOICE_ID}/credit-notes`
    );
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({
      creditNote: RAW_CREDIT_NOTE,
      invoice: updatedInvoice,
    });
  });

  const result = await issueAdminCreditNote(session, INVOICE_ID, {
    amountMinor: ' 1000 ',
    reason: '  Partial refund  ',
    unexpected: 'ignored',
  });

  assert.deepEqual(session.calls[0].options.body, {
    amountMinor: 1000,
    reason: 'Partial refund',
  });
  assert.equal(result.creditNote.id, CREDIT_NOTE_ID);
  assert.equal(result.creditNote.creditNoteNumber, 'CN-20261201-ABCDEF01');
  assert.equal(result.creditNote.amountMinor, 1000);
  assert.equal(result.creditNote.status, 'issued');
  assert.equal(result.creditNote.issuedAt, '2026-12-02T00:00:00.000Z');
  assert.equal(result.invoice.id, INVOICE_ID);
  assert.equal(result.invoice.creditedMinor, 2000);
  assert.equal(result.invoice.balanceMinor, 58000);

  const keySession = createSession(() =>
    envelope({ creditNote: RAW_CREDIT_NOTE, invoice: updatedInvoice })
  );

  await issueAdminCreditNote(keySession, INVOICE_ID, {
    amountMinor: 1000,
    reason: 'Partial refund',
  });
  await issueAdminCreditNote(keySession, INVOICE_ID, {
    amountMinor: 1000,
    reason: 'Partial refund',
  });
  assert.notEqual(
    keySession.calls[0].options.headers['Idempotency-Key'],
    keySession.calls[1].options.headers['Idempotency-Key']
  );

  const unused = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => issueAdminCreditNote(unused, 'nope', { amountMinor: 1, reason: 'x' }),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.invoiceId);
      return true;
    }
  );
  assert.equal(unused.calls.length, 0);

  const invalidCases = [
    [{ amountMinor: 0, reason: 'Refund' }, 'amountMinor'],
    [{ amountMinor: '1.5', reason: 'Refund' }, 'amountMinor'],
    [{ amountMinor: '', reason: 'Refund' }, 'amountMinor'],
    [{ amountMinor: 100, reason: '' }, 'reason'],
    [{ amountMinor: 100, reason: 'x'.repeat(501) }, 'reason'],
  ];

  for (const [input, key] of invalidCases) {
    const invalid = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => issueAdminCreditNote(invalid, INVOICE_ID, input),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.ok(error.errors[key]);
        return true;
      }
    );
    assert.equal(invalid.calls.length, 0);
  }

  const badPayloads = [
    { status: 'success' },
    { status: 'success', invoice: updatedInvoice },
    { status: 'success', creditNote: RAW_CREDIT_NOTE },
    {
      status: 'success',
      creditNote: { creditNoteNumber: 'NO-ID' },
      invoice: updatedInvoice,
    },
    {
      status: 'success',
      creditNote: RAW_CREDIT_NOTE,
      invoice: { invoiceNumber: 'NO-ID' },
    },
    {
      creditNote: RAW_CREDIT_NOTE,
      invoice: updatedInvoice,
    },
  ];

  for (const data of badPayloads) {
    const badSession = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () =>
        issueAdminCreditNote(badSession, INVOICE_ID, {
          amountMinor: 1000,
          reason: 'Partial refund',
        }),
      (error) => error instanceof AdminBffError && error.status === 502
    );
  }

  const apiErrors = [
    Object.assign(new Error('A void invoice cannot be credited'), {
      status: 409,
      errorCode: 'INVOICE_VOID',
    }),
    Object.assign(new Error('Credit amount exceeds the invoice'), {
      status: 409,
      errorCode: 'CREDIT_NOTE_EXCEEDS_INVOICE',
    }),
    Object.assign(new Error('Invoice not found'), {
      status: 404,
      errorCode: 'INVOICE_NOT_FOUND',
    }),
  ];

  for (const apiError of apiErrors) {
    const failing = createSession(() => {
      throw apiError;
    });

    await assert.rejects(
      () =>
        issueAdminCreditNote(failing, INVOICE_ID, {
          amountMinor: 1000,
          reason: 'Partial refund',
        }),
      (error) => error === apiError
    );
  }
});
