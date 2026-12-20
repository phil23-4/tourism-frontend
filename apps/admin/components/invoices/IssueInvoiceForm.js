import { useEffect, useState } from 'react';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  normalizeInvoice,
  invoiceErrorMessage,
  validateIssueInvoiceInput,
} from '../../lib/invoices';

const UNEXPECTED_RESPONSE =
  'The API returned an unexpected invoice response. Please try again.';

export default function IssueInvoiceForm({
  initialBookingId = '',
  onCreated,
  onUnauthorized,
}) {
  const [bookingId, setBookingId] = useState(initialBookingId || '');
  const [dueAt, setDueAt] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (initialBookingId) setBookingId(initialBookingId);
  }, [initialBookingId]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pending) return;

    setFormError('');

    const validation = validateIssueInvoiceInput({ bookingId, dueAt });
    setErrors(validation.errors);

    if (!validation.valid) return;

    setPending(true);

    try {
      const payload = await adminRequest('/api/admin/invoices', {
        method: 'POST',
        body: validation.value,
      });

      if (!payload?.invoice) throw new Error(UNEXPECTED_RESPONSE);

      const invoice = normalizeInvoice(payload.invoice);

      setBookingId('');
      setDueAt('');
      setErrors({});
      onCreated?.(invoice);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setPending(false);
        onUnauthorized?.();
        return;
      }

      const fieldErrors = {};

      if (typeof requestError?.errors?.bookingId === 'string') {
        fieldErrors.bookingId = requestError.errors.bookingId;
      }
      if (typeof requestError?.errors?.dueAt === 'string') {
        fieldErrors.dueAt = requestError.errors.dueAt;
      }

      setErrors(fieldErrors);

      if (Object.keys(fieldErrors).length === 0) {
        setFormError(
          invoiceErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not issue that invoice. Please try again.'
          )
        );
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <section
      id="issue-invoice"
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="issue-invoice-heading"
    >
      <div>
        <p className="admin-eyebrow">From a booking</p>
        <h2
          id="issue-invoice-heading"
          className="mt-1 text-lg font-semibold"
        >
          Issue invoice
        </h2>
        <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
          Issue an invoice for an existing booking. Leave the due date blank
          to use the API default (14 days after issue).
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-5 flex flex-wrap items-start gap-4"
      >
        <FormField
          id="issue-invoice-booking"
          label="Booking id"
          required
          hint="The 24-character hexadecimal id of an existing booking."
          error={errors.bookingId}
          className="w-full sm:w-[330px]"
        >
          {({ id, describedBy, invalid, required }) => (
            <input
              id={id}
              name="bookingId"
              type="text"
              value={bookingId}
              onChange={(event) => {
                setBookingId(event.target.value);
                if (errors.bookingId) {
                  setErrors((current) => ({ ...current, bookingId: '' }));
                }
                if (formError) setFormError('');
              }}
              placeholder="Booking id"
              autoComplete="off"
              spellCheck={false}
              required={required}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              className="admin-field font-mono"
            />
          )}
        </FormField>

        <FormField
          id="issue-invoice-due"
          label="Due date"
          optional
          hint="Stored as an ISO timestamp when the invoice is created."
          error={errors.dueAt}
          className="w-full sm:w-[230px]"
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="dueAt"
              type="datetime-local"
              value={dueAt}
              onChange={(event) => {
                setDueAt(event.target.value);
                if (errors.dueAt) {
                  setErrors((current) => ({ ...current, dueAt: '' }));
                }
                if (formError) setFormError('');
              }}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              className="admin-field"
            />
          )}
        </FormField>

        <div className="flex items-center sm:mt-7">
          <Button type="submit" loading={pending}>
            Issue invoice
          </Button>
        </div>
      </form>

      {formError ? (
        <InlineMessage tone="error" className="mt-4">
          {formError}
        </InlineMessage>
      ) : null}
    </section>
  );
}
