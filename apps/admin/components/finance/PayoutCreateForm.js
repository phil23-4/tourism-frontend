import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import {
  Button,
  ConfirmDialog,
  FormField,
  InlineMessage,
  Money,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  FINANCE_CURRENCIES,
  PAYOUT_PROVIDERS,
  PAYOUT_PROVIDER_LABELS,
  majorToMinor,
  validatePayoutCreateInput,
} from '../../lib/finance';
import { roleLabel } from '../../lib/users';

const DEFAULT_FORM = {
  recipient: '',
  amountMajor: '',
  currency: 'USD',
  provider: 'manual',
  providerAccountId: '',
  booking: '',
  reference: '',
  notes: '',
};

export default function PayoutCreateForm({ onCreated, onCancel }) {
  const router = useRouter();
  const [form, setForm] = useState(DEFAULT_FORM);
  const [recipientOptions, setRecipientOptions] = useState([]);
  const [recipientLoading, setRecipientLoading] = useState(true);
  const [recipientError, setRecipientError] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [pendingValue, setPendingValue] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmError, setConfirmError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadRecipients() {
      setRecipientLoading(true);
      setRecipientError('');

      try {
        const payload = await adminRequest(
          '/api/admin/users/guide-options',
          { signal: controller.signal }
        );

        if (!active) return;
        setRecipientOptions(
          Array.isArray(payload?.guides) ? payload.guides : []
        );
      } catch (error) {
        if (!active || error?.name === 'AbortError') return;

        if (error?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setRecipientError(
          error?.message ||
            'We could not load payout recipients. Please try again.'
        );
      } finally {
        if (active) setRecipientLoading(false);
      }
    }

    loadRecipients();

    return () => {
      active = false;
      controller.abort();
    };
  }, [router]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const onSubmit = (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validatePayoutCreateInput({
      ...form,
      amountMinor: majorToMinor(form.amountMajor),
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError('');
      return;
    }

    setErrors({});
    setFormError('');
    setConfirmError('');
    setPendingValue(validation.value);
  };

  const closeDialog = () => {
    if (saving) return;
    setPendingValue(null);
    setConfirmError('');
  };

  const createPayout = async () => {
    if (!pendingValue || saving) return;

    setSaving(true);
    setConfirmError('');

    try {
      const payload = await adminRequest('/api/admin/payouts', {
        method: 'POST',
        body: pendingValue,
      });

      if (!payload?.payout?.id) {
        throw new Error('The API returned an unexpected payout response.');
      }

      setSaving(false);
      setPendingValue(null);
      onCreated?.(payload.payout);
    } catch (error) {
      if (error?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      if (error?.errors && typeof error.errors === 'object') {
        setErrors(error.errors);
        setConfirmError(
          error?.message || 'Check the payout details and try again.'
        );
      } else {
        setConfirmError(
          error?.message ||
            'We could not create that payout. Please try again.'
        );
      }
      setSaving(false);
    }
  };

  const selectedRecipient = recipientOptions.find(
    (option) => option.id === form.recipient
  );

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-6" noValidate>
        {formError ? (
          <InlineMessage tone="error">{formError}</InlineMessage>
        ) : null}

        <section className="admin-panel p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Payout details</h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Payouts draw from the available ledger balance. A payout cannot
            exceed the available currency balance after pending payouts.
          </p>

          <div className="mt-5 space-y-5">
            {recipientError ? (
              <InlineMessage tone="error">{recipientError}</InlineMessage>
            ) : null}

            <FormField
              id="payout-recipient"
              label="Recipient"
              error={errors.recipient}
              hint={
                recipientLoading
                  ? 'Loading guides…'
                  : 'Choose the guide or lead guide receiving the payout.'
              }
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={form.recipient}
                  onChange={(event) =>
                    updateField('recipient', event.target.value)
                  }
                  className="admin-field"
                  disabled={recipientLoading}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">Choose a recipient</option>
                  {recipientOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name || option.username} ·{' '}
                      {roleLabel(option.role)}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="payout-amount"
                label="Amount"
                error={errors.amountMinor}
                hint="Major currency units. Converted to minor units for the API."
              >
                {({ id, describedBy, invalid }) => (
                  <input
                    id={id}
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amountMajor}
                    onChange={(event) =>
                      updateField('amountMajor', event.target.value)
                    }
                    className="admin-field"
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  />
                )}
              </FormField>

              <FormField
                id="payout-currency"
                label="Currency"
                error={errors.currency}
              >
                {({ id, describedBy, invalid }) => (
                  <select
                    id={id}
                    value={form.currency}
                    onChange={(event) =>
                      updateField('currency', event.target.value)
                    }
                    className="admin-field"
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  >
                    {FINANCE_CURRENCIES.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              <FormField
                id="payout-provider"
                label="Payout provider"
                error={errors.provider}
                hint="Stripe Connect transfers execute through the recipient's active Connect account."
              >
                {({ id, describedBy, invalid }) => (
                  <select
                    id={id}
                    value={form.provider}
                    onChange={(event) =>
                      updateField('provider', event.target.value)
                    }
                    className="admin-field"
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  >
                    {PAYOUT_PROVIDERS.map((provider) => (
                      <option key={provider} value={provider}>
                        {PAYOUT_PROVIDER_LABELS[provider]}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              {form.provider === 'stripe_connect' ? (
                <FormField
                  id="payout-provider-account"
                  label="Connect account override"
                  optional
                  error={errors.providerAccountId}
                  hint="Leave blank to use the recipient's active payout account."
                >
                  {({ id, describedBy, invalid }) => (
                    <input
                      id={id}
                      type="text"
                      value={form.providerAccountId}
                      onChange={(event) =>
                        updateField(
                          'providerAccountId',
                          event.target.value
                        )
                      }
                      className="admin-field"
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                    />
                  )}
                </FormField>
              ) : null}
            </div>

            <FormField
              id="payout-booking"
              label="Related booking"
              optional
              error={errors.booking}
              hint="Optional 24-character booking ID this payout relates to."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={form.booking}
                  onChange={(event) =>
                    updateField('booking', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="payout-reference"
              label="Reference"
              optional
              error={errors.reference}
              hint="Optional operator reference stored on the payout."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  maxLength={200}
                  value={form.reference}
                  onChange={(event) =>
                    updateField('reference', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="payout-notes"
              label="Notes"
              optional
              error={errors.notes}
            >
              {({ id, describedBy, invalid }) => (
                <textarea
                  id={id}
                  rows={3}
                  maxLength={1000}
                  value={form.notes}
                  onChange={(event) =>
                    updateField('notes', event.target.value)
                  }
                  className="admin-field h-auto min-h-[112px] resize-y py-3"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="secondary"
            onClick={() => (onCancel ? onCancel() : router.push('/finance/payouts'))}
          >
            Cancel
          </Button>
          <Button type="submit">Create payout</Button>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(pendingValue)}
        onClose={closeDialog}
        title="Create this payout?"
        description="This records a payout against the platform ledger. Stripe Connect transfers execute immediately; manual and Paynow payouts stay pending until settled."
        confirmLabel="Create payout"
        pendingLabel="Creating payout…"
        tone="default"
        pending={saving}
        error={confirmError}
        onConfirm={createPayout}
      >
        {pendingValue ? (
          <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
            <p className="text-sm text-ink">
              Recipient:{' '}
              {selectedRecipient?.name ||
                selectedRecipient?.username ||
                pendingValue.recipient}
            </p>
            <p className="mt-1 text-sm text-ink">
              Amount:{' '}
              <Money
                amount={pendingValue.amountMinor}
                currency={pendingValue.currency}
                minor
              />
            </p>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Provider: {PAYOUT_PROVIDER_LABELS[pendingValue.provider]}
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
