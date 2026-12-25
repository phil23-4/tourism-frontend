import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAdminCan } from '../AdminPermissionContext';
import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import {
  Button,
  ConfirmDialog,
  FormField,
  InlineMessage,
  Money,
} from '../ui';
import { RefundStatusBadge } from './FinanceBadges';
import { adminRequest } from '../../lib/admin-client';
import {
  canCompleteRefund,
  canRefundPayment,
  formatFinanceDateTime,
  getPaymentReference,
  getRefundReference,
  majorToMinor,
  refundTriggerLabel,
  refundableMinor,
  validateRefundCompletionInput,
  validateRefundCreateInput,
} from '../../lib/finance';

function RefundDetail({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
        {children || '—'}
      </dd>
    </div>
  );
}

export default function RefundPanel({ payment, refunds, onChanged }) {
  const router = useRouter();
  const [amountMajor, setAmountMajor] = useState('');
  const [reason, setReason] = useState('');
  const [overridePolicy, setOverridePolicy] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [pendingComplete, setPendingComplete] = useState(null);
  const [evidenceReference, setEvidenceReference] = useState('');
  const [completeFieldError, setCompleteFieldError] = useState('');
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState('');
  const canManage = useAdminCan(['managePayments']);
  const currency = payment?.currency || 'USD';
  const maxRefundable = refundableMinor(payment);
  const canRefund = canRefundPayment(payment);
  const enteredMinor = amountMajor.trim()
    ? majorToMinor(amountMajor)
    : null;
  const plannedMinor =
    amountMajor.trim() === ''
      ? maxRefundable
      : enteredMinor;

  const openCreateDialog = () => {
    const nextErrors = {};

    if (amountMajor.trim() !== '' && enteredMinor === null) {
      nextErrors.amountMinor = 'Enter a valid refund amount';
    }

    if (
      enteredMinor !== null &&
      enteredMinor !== undefined &&
      enteredMinor > maxRefundable
    ) {
      nextErrors.amountMinor = 'The refund exceeds the remaining refundable amount';
    }

    const validation = validateRefundCreateInput({
      amountMinor:
        amountMajor.trim() === ''
          ? undefined
          : enteredMinor === null
            ? undefined
            : enteredMinor,
      reason,
      overridePolicy,
    });

    Object.assign(nextErrors, validation.errors);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError('');
      return;
    }

    setErrors({});
    setFormError('');
    setCreateError('');
    setCreateOpen(true);
  };

  const closeCreateDialog = () => {
    if (creating) return;
    setCreateOpen(false);
    setCreateError('');
  };

  const createRefund = async () => {
    if (creating) return;

    const body = {
      reason: reason.trim(),
      overridePolicy,
    };

    if (amountMajor.trim() !== '') {
      body.amountMinor = enteredMinor;
    }

    setCreating(true);
    setCreateError('');

    try {
      const payload = await adminRequest(
        `/api/admin/payments/${encodeURIComponent(payment.id)}/refunds`,
        { method: 'POST', body }
      );

      if (!payload?.refund) {
        throw new Error('The API returned an unexpected refund response.');
      }

      setCreating(false);
      setCreateOpen(false);
      setAmountMajor('');
      setReason('');
      setOverridePolicy(false);
      onChanged?.('The refund has been created.');
    } catch (requestError) {
      if (requestError?.status === 401) {
        setCreating(false);
        await router.replace('/signin');
        return;
      }

      setCreating(false);
      setCreateError(
        requestError?.message ||
          'We could not create that refund. Please try again.'
      );
    }
  };

  const closeCompleteDialog = () => {
    if (completing) return;
    setPendingComplete(null);
    setCompleteError('');
    setEvidenceReference('');
    setCompleteFieldError('');
  };

  const completeRefund = async () => {
    if (!pendingComplete || completing) return;

    const validation = validateRefundCompletionInput({ evidenceReference });

    if (!validation.valid) {
      setCompleteFieldError(validation.errors.evidenceReference);
      return;
    }

    setCompleting(true);
    setCompleteError('');
    setCompleteFieldError('');

    try {
      const payload = await adminRequest(
        `/api/admin/refunds/${encodeURIComponent(
          pendingComplete.id
        )}/complete`,
        { method: 'POST', body: validation.value }
      );

      if (!payload?.refund) {
        throw new Error('The API returned an unexpected refund response.');
      }

      setCompleting(false);
      setPendingComplete(null);
      setEvidenceReference('');
      onChanged?.('The refund has been marked complete.');
    } catch (requestError) {
      if (requestError?.status === 401) {
        setCompleting(false);
        await router.replace('/signin');
        return;
      }

      setCompleting(false);
      setCompleteError(
        requestError?.message ||
          'We could not complete that refund. Please try again.'
      );
    }
  };

  if (!canManage) {
    return (
      <div className="space-y-6">
        <p className="text-sm leading-[22px] text-ink-muted">
          Your role can view refunds and their status but cannot create or
          complete them.
        </p>
        {refunds.length === 0 ? null : (
          <p className="text-[13px] leading-[18px] text-ink-muted">
            {refunds.length} refund{refunds.length === 1 ? '' : 's'} on this
            payment.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {canRefund ? (
        <section className="admin-panel p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Refund payment</h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            {formatMinorAmount(maxRefundable, currency)} remains refundable.
            Paynow and manual refunds are recorded as pending manual refunds.
          </p>

          {formError ? (
            <InlineMessage tone="error" className="mt-4">
              {formError}
            </InlineMessage>
          ) : null}

          <div className="mt-5 space-y-5">
            <FormField
              id="refund-amount"
              label="Refund amount"
              optional
              error={errors.amountMinor}
              hint={`Enter ${currency} major units. Leave blank to refund the remaining ${formatMinorAmount(
                maxRefundable,
                currency
              )}.`}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="0"
                  step="0.01"
                  value={amountMajor}
                  onChange={(event) => setAmountMajor(event.target.value)}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="refund-reason"
              label="Reason"
              optional
              error={errors.reason}
            >
              {({ id, describedBy, invalid }) => (
                <textarea
                  id={id}
                  rows={2}
                  maxLength={500}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className="admin-field h-auto min-h-[80px] resize-y py-3"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-line-soft bg-surface-raised p-4 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={overridePolicy}
                onChange={(event) =>
                  setOverridePolicy(event.target.checked)
                }
                className="mt-0.5 h-5 w-5 rounded border-field text-accent focus:ring-accent"
              />
              <span>
                <span className="block font-medium text-ink">
                  Override cancellation policy
                </span>
                <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-muted">
                  Allow a goodwill refund beyond the snapshotted policy cap.
                </span>
              </span>
            </label>

            <Button type="button" onClick={openCreateDialog}>
              Refund payment
            </Button>
          </div>
        </section>
      ) : null}

      <section className="admin-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Refund history</h2>
        <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
          Refund records for payment {getPaymentReference(payment)}.
        </p>

        {refunds.length === 0 ? (
          <p className="mt-4 text-sm leading-[22px] text-ink-muted">
            No refunds have been recorded for this payment.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {refunds.map((refund) => (
              <li
                key={refund.id}
                className="rounded-2xl border border-line-soft bg-surface-raised p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {getRefundReference(refund)}
                    </p>
                    <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                      {refundTriggerLabel(refund.trigger)} ·{' '}
                      {refund.provider || 'provider unknown'}
                      {refund.manual ? ' · manual settlement' : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Money
                      amount={refund.amountMinor}
                      currency={refund.currency || currency}
                      minor
                      className="font-medium text-ink"
                    />
                    <RefundStatusBadge status={refund.status} />
                  </div>
                </div>

                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  {refund.providerRefundId ? (
                    <RefundDetail label="Provider refund ID">
                      {refund.providerRefundId}
                    </RefundDetail>
                  ) : null}
                  {refund.processedAt ? (
                    <RefundDetail label="Processed">
                      {formatFinanceDateTime(refund.processedAt)}
                    </RefundDetail>
                  ) : null}
                  {refund.evidenceReference ? (
                    <div className="sm:col-span-2">
                      <RefundDetail label="Evidence reference">
                        {refund.evidenceReference}
                      </RefundDetail>
                    </div>
                  ) : null}
                  {refund.overridePolicy ? (
                    <RefundDetail label="Cancellation policy">
                      Overridden for this refund
                    </RefundDetail>
                  ) : null}
                  {refund.reason ? (
                    <div className="sm:col-span-2">
                      <RefundDetail label="Reason">
                        {refund.reason}
                      </RefundDetail>
                    </div>
                  ) : null}
                  {refund.failureMessage ? (
                    <div className="sm:col-span-2">
                      <RefundDetail label="Failure">
                        {refund.failureMessage}
                      </RefundDetail>
                    </div>
                  ) : null}
                </dl>

                {canCompleteRefund(refund) ? (
                  <div className="mt-4">
                    <Button
                      variant="accent"
                      size="sm"
                      onClick={() => {
                        setCompleteError('');
                        setEvidenceReference('');
                        setCompleteFieldError('');
                        setPendingComplete(refund);
                      }}
                    >
                      Complete refund
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={createOpen}
        onClose={closeCreateDialog}
        title="Refund this payment?"
        description="This creates a refund against the payment. Stripe refunds execute immediately; Paynow and manual refunds wait for operator settlement."
        confirmLabel="Create refund"
        pendingLabel="Creating refund…"
        tone="danger"
        pending={creating}
        error={createError}
        onConfirm={createRefund}
      >
        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          <p className="text-sm text-ink">
            Refund amount:{' '}
            <Money amount={plannedMinor} currency={currency} minor />
          </p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Cancellation policy override:{' '}
            {overridePolicy ? 'yes' : 'no'}
          </p>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(pendingComplete)}
        onClose={closeCompleteDialog}
        title="Complete this refund?"
        description="Confirm that this manual refund has been settled. The payment and booking refund totals will be updated."
        confirmLabel="Complete refund"
        pendingLabel="Completing refund…"
        tone="accent"
        pending={completing}
        error={completeError}
        onConfirm={completeRefund}
      >
        {pendingComplete ? (
          <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
            <p className="text-sm text-ink">
               {getRefundReference(pendingComplete)} ·{' '}
              <Money
                amount={pendingComplete.amountMinor}
                currency={pendingComplete.currency || currency}
               minor
              />
            </p>
            <FormField
              id={`refund-evidence-${pendingComplete.id}`}
              label="Bank or provider reference"
              error={completeFieldError}
              hint="The evidence reference for the completed manual or Paynow refund."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  name="evidenceReference"
                  type="text"
                  autoComplete="off"
                  value={evidenceReference}
                  onChange={(event) => {
                    setEvidenceReference(event.target.value);
                    setCompleteFieldError('');
                  }}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
