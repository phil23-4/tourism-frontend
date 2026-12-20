import { useEffect, useState } from 'react';
import { ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  invoiceErrorMessage,
  normalizeInvoice,
  validateVoidInvoiceInput,
} from '../../lib/invoices';

const UNEXPECTED_RESPONSE =
  'The API returned an unexpected invoice response. Please try again.';

export default function VoidInvoiceDialog({
  open,
  invoice,
  onClose,
  onVoided,
  onUnauthorized,
}) {
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
      setPending(false);
    }
  }, [open, invoice?.id]);

  const handleClose = () => {
    if (pending) return;
    setError('');
    onClose?.();
  };

  const handleConfirm = async () => {
    if (pending || !invoice?.id) return;

    const validation = validateVoidInvoiceInput({ reason });

    if (!validation.valid) {
      setError(
        Object.values(validation.errors)[0] ||
          'Check the void reason and try again.'
      );
      return;
    }

    setPending(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/invoices/${encodeURIComponent(invoice.id)}/void`,
        {
          method: 'POST',
          body: validation.value,
        }
      );

      if (!payload?.invoice) throw new Error(UNEXPECTED_RESPONSE);

      onVoided?.(normalizeInvoice(payload.invoice));
    } catch (requestError) {
      if (requestError?.status === 401) {
        onUnauthorized?.();
        return;
      }

      setError(
        invoiceErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not void that invoice. Please try again.'
        )
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onClose={handleClose}
      title={`Void ${invoice?.invoiceNumber || 'this invoice'}?`}
      description="Voiding marks the invoice as void. It cannot be issued, paid or credited afterwards."
      confirmLabel="Void invoice"
      pendingLabel="Voiding invoice…"
      tone="danger"
      pending={pending}
      error={error}
      onConfirm={handleConfirm}
    >
      <FormField
        id="void-invoice-reason"
        label="Reason"
        optional
        hint="Optional. Recorded on the invoice and in the audit trail."
      >
        {({ id, describedBy }) => (
          <textarea
            id={id}
            name="voidReason"
            value={reason}
            rows={3}
            maxLength={500}
            onChange={(event) => {
              setReason(event.target.value);
              if (error) setError('');
            }}
            aria-describedby={describedBy}
            className="admin-field h-auto min-h-[88px] py-2.5"
            placeholder="Why is this invoice being voided?"
          />
        )}
      </FormField>
    </ConfirmDialog>
  );
}
