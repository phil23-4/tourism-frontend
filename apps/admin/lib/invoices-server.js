// Server-side invoice and credit-note operations for the admin BFF routes.
//
// The API mounts these routes at /v1/admin/invoices. Every response is wrapped
// in `{ status: 'success', ... }`:
//   list          -> { invoices: { results, page, limit, totalPages, totalResults } }
//   detail        -> { invoice, creditNotes }
//   issue / void  -> { invoice }
//   credit note   -> { creditNote, invoice }
// Every wrapper validates ids and inputs locally, forwards only fields the API
// understands, attaches a fresh Idempotency-Key to each state-changing call,
// unwraps the success envelope strictly and normalises the result.
//
// Just like the rest of the admin, invoices are created from an existing
// booking. There is no admin share-link management or PDF endpoint here.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  buildInvoiceListQuery,
  isInvoiceId,
  normalizeCreditNote,
  normalizeInvoice,
  validateCreditNoteInput,
  validateInvoiceListQuery,
  validateIssueInvoiceInput,
  validateVoidInvoiceInput,
} from './invoices.js';

export const INVOICES_API = '/v1/admin/invoices';

const UNEXPECTED = Object.freeze({
  list: 'The API returned an unexpected invoice list response.',
  detail: 'The API returned an unexpected invoice detail response.',
  invoice: 'The API returned an unexpected invoice response.',
  creditNote: 'The API returned an unexpected credit note response.',
});

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidInvoiceId() {
  return new AdminBffError(
    'Invalid invoice id',
    400,
    'VALIDATION_ERROR',
    { invoiceId: 'Invalid invoice id' }
  );
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function assertSuccessEnvelope(data, message) {
  if (!isPlainObject(data) || data.status !== 'success') {
    throw new AdminBffError(message, 502);
  }

  return data;
}

function invoiceEntity(data, message) {
  const raw = data?.invoice;

  if (!isPlainObject(raw)) throw new AdminBffError(message, 502);

  const invoice = normalizeInvoice(raw);

  if (!invoice.id) throw new AdminBffError(message, 502);

  return invoice;
}

function creditNoteEntity(data, message) {
  const raw = data?.creditNote;

  if (!isPlainObject(raw)) throw new AdminBffError(message, 502);

  const creditNote = normalizeCreditNote(raw);

  if (!creditNote.id) throw new AdminBffError(message, 502);

  return creditNote;
}

export async function listAdminInvoices(session, input = {}) {
  const validation = validateInvoiceListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const data = await callAdminApi(
    session,
    `${INVOICES_API}?${buildInvoiceListQuery(validation.value)}`
  );
  const message = UNEXPECTED.list;
  const payload = assertSuccessEnvelope(data, message);
  const pageData = payload.invoices;

  if (!isPlainObject(pageData) || !Array.isArray(pageData.results)) {
    throw new AdminBffError(message, 502);
  }

  const invoices = pageData.results.map((entry) => {
    if (!isPlainObject(entry)) throw new AdminBffError(message, 502);

    const invoice = normalizeInvoice(entry);

    if (!invoice.id) throw new AdminBffError(message, 502);

    return invoice;
  });

  return {
    invoices,
    page: Math.max(1, Number(pageData.page) || page),
    limit: Math.max(1, Number(pageData.limit) || limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminInvoice(session, invoiceId) {
  if (!isInvoiceId(invoiceId)) throw invalidInvoiceId();

  const data = await callAdminApi(
    session,
    `${INVOICES_API}/${invoiceId}`
  );
  const message = UNEXPECTED.detail;
  const payload = assertSuccessEnvelope(data, message);
  const invoice = invoiceEntity(payload, message);

  if (!Array.isArray(payload.creditNotes)) {
    throw new AdminBffError(message, 502);
  }

  const creditNotes = payload.creditNotes.map((entry) => {
    if (!isPlainObject(entry)) throw new AdminBffError(message, 502);

    const creditNote = normalizeCreditNote(entry);

    if (!creditNote.id) throw new AdminBffError(message, 502);

    return creditNote;
  });

  return { invoice, creditNotes };
}

export async function issueAdminInvoice(session, input = {}) {
  const validation = validateIssueInvoiceInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, INVOICES_API, {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  const message = UNEXPECTED.invoice;

  return invoiceEntity(assertSuccessEnvelope(data, message), message);
}

export async function voidAdminInvoice(session, invoiceId, input = {}) {
  if (!isInvoiceId(invoiceId)) throw invalidInvoiceId();

  const validation = validateVoidInvoiceInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${INVOICES_API}/${invoiceId}/void`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  const message = UNEXPECTED.invoice;

  return invoiceEntity(assertSuccessEnvelope(data, message), message);
}

export async function issueAdminCreditNote(session, invoiceId, input = {}) {
  if (!isInvoiceId(invoiceId)) throw invalidInvoiceId();

  const validation = validateCreditNoteInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${INVOICES_API}/${invoiceId}/credit-notes`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  const message = UNEXPECTED.creditNote;
  const payload = assertSuccessEnvelope(data, message);

  return {
    creditNote: creditNoteEntity(payload, message),
    invoice: invoiceEntity(payload, message),
  };
}
