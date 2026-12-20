import { useState } from 'react';
import {
  Button,
  ConfirmDialog,
  FormField,
  InlineMessage,
  Money,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  formatInvoiceMoney,
  invoiceCreditableMinor,
  invoiceErrorMessage,
  normalizeCreditNote,
  normalizeInvoice,
  validateCreditNoteInput,
} from '../../lib/invoices';

const UNEXPECTED_RESPONSE =
  'The API returned an unexpected credit note response. Please try again.';

export default function IssueCreditNoteForm({
  invoice,
  onIssued,
  onUnauthorized,
}) {
  const [amountMinor, setAmountMinor] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);

  if (!invoice || invoice.status === 'void') return null;

  const currency = invoice.currency || 'USD';
  const availableMinor = invoiceCreditableMinor(invoice);
  const validation = validateCreditNoteInput(
    { amountMinor, reason },
    { availableMinor }
  );

  if (availableMinor <= 0) {
    return (
      <section
        className="admin-panel p-5"
        aria-labelledby="issue-credit-note-heading"
      >
        <h2
          id="issue-credit-note-heading"
          className="text-base font-semibold"
        >
          Issue credit note
        </h2>
        <p className="mt-2 text-sm leading-[22px] text-ink-soft">
          This invoice has no remaining balance to credit.
        </p>
      </section>
    );
  }

  const handleSubmit = (event) => {
    event.preventDefault();
    if (pending) return;

    setError('');
    setErrors(validation.errors);

    if (!validation.valid) return;

    setConfirmOpen(true);
  };

  const handleClose = () => {
    if (pending) return;
    setConfirmOpen(false);
    setError('');
  };

  const handleConfirm = async () => {
    if (pending) return;

    const result = validateCreditNoteInput(
      { amountMinor, reason },
      { availableMinor }
    );

    setErrors(result.errors);

    if (!result.valid) {
      setConfirmOpen(false);
      return;
    }

    setPending(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/invoices/${encodeURIComponent(invoice.id)}/credit-notes`,
        {
          method: 'POST',
          body: result.value,
        }
      );

      if (!payload?.creditNote || !payload?.invoice) {
        throw new Error(UNEXPECTED_RESPONSE);
      }

      const creditNote = normalizeCreditNote(payload.creditNote);
      const nextInvoice = normalizeInvoice(payload.invoice);

      setConfirmOpen(false);
      setAmountMinor('');
      setReason('');
      setErrors({});
      onIssued?.(creditNote, nextInvoice);
    } catch (requestError) {
      if (requestError?.status === 401) {
        onUnauthorized?.();
        return;
      }

      setError(
        invoiceErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not issue that credit note. Please try again.'
        )
      );
    } finally {
      setPending(false);
    }
  };

  const previewLabel =
    validation.value.amountMinor !== undefined
      ? formatInvoiceMoney(validation.value.amountMinor, currency)
      : '';
  const availableLabel =
    formatInvoiceMoney(availableMinor, currency) ||
    `${availableMinor} minor units`;

  return (
    <section
      className="admin-panel p-5"
      aria-labelledby="issue-credit-note-heading"
    >
      <h2 id="issue-credit-note-heading" className="text-base font-semibold">
        Issue credit note
      </h2>
      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
        {availableLabel} remains available to credit. Amounts are whole minor
        units (for example 500 = 5.00).
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <FormField
          id="credit-note-amount"
          label="Amount (minor units)"
          required
          hint={`Enter at least 1 and at most ${availableMinor} minor units.`}
          error={errors.amountMinor}
        >
          {({ id, describedBy, invalid, required }) => (
            <input
              id={id}
              name="amountMinor"
              type="number"
              inputMode="numeric"
              min="1"
              max={availableMinor}
              step="1"
              value={amountMinor}
              onChange={(event) => {
                setAmountMinor(event.target.value);
                if (errors.amountMinor) {
                  setErrors((current) => ({
                    ...current,
                    amountMinor: '',
                  }));
                }
                if (error) setError('');
              }}
              placeholder="e.g. 500"
              required={required}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              className="admin-field"
            />
          )}
        </FormField>

        <FormField
          id="credit-note-reason"
          label="Reason"
          required
          error={errors.reason}
        >
          {({ id, describedBy, invalid, required }) => (
            <textarea
              id={id}
              name="reason"
              value={reason}
              rows={3}
              maxLength={500}
              onChange={(event) => {
                setReason(event.target.value);
                if (errors.reason) {
                  setErrors((current) => ({ ...current, reason: '' }));
                }
                if (error) setError('');
              }}
              placeholder="Why is this credit being issued?"
              required={required}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              className="admin-field h-auto min-h-[88px] py-2.5"
            />
          )}
        </FormField>

        {error && !confirmOpen ? (
          <InlineMessage tone="error">{error}</InlineMessage>
        ) : null}

        <Button type="submit" loading={pending}>
          Review credit note
        </Button>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        onClose={handleClose}
        title={
          previewLabel
            ? `Issue credit note for ${previewLabel}?`
            : 'Issue this credit note?'
        }
        description="Review the credit amount and reason. Issuing a credit note reduces the amount owed on this invoice."
        confirmLabel="Issue credit note"
        pendingLabel="Issuing credit note…"
        pending={pending}
        error={error}
        onConfirm={handleConfirm}
      >
        <dl className="space-y-3 text-sm">
          <div className="flex items-start justify-between gap-4">
            <dt className="text-ink-muted">Amount</dt>
            <dd className="font-semibold text-ink">
              <Money
                amount={validation.value.amountMinor || 0}
                currency={currency}
                minor
              />
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Reason</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-ink">
              {reason.trim()}
            </dd>
          </div>
        </dl>
      </ConfirmDialog>
    </section>
  );
}
