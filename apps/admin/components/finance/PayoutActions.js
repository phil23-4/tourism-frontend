import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAdminCan } from '../AdminPermissionContext';
import { Button, ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { canSettlePayout } from '../../lib/finance';

const ACTION_COPY = {
  'mark-paid': {
    label: 'Mark paid',
    variant: 'accent',
    title: 'Mark this payout as paid?',
    description:
      'Confirm that the payout has been settled with the recipient. This records the payout in the platform ledger.',
    confirmLabel: 'Mark paid',
    pendingLabel: 'Marking paid…',
    tone: 'accent',
    success: 'The payout has been marked as paid.',
  },
  fail: {
    label: 'Mark failed',
    variant: 'danger-subtle',
    title: 'Mark this payout as failed?',
    description:
      'This marks the payout as failed and releases any reserved balance. Add an optional reason for the record.',
    confirmLabel: 'Mark failed',
    pendingLabel: 'Marking failed…',
    tone: 'danger',
    success: 'The payout has been marked as failed.',
  },
};

export default function PayoutActions({
  payout,
  onUpdated,
  onNotice,
  stacked = false,
  size = 'sm',
  emptyText = '',
}) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState(null);
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canManage = useAdminCan(['managePayments']);
  const canSettle = canManage && canSettlePayout(payout);
  const copy = pendingAction ? ACTION_COPY[pendingAction] : null;

  const openAction = (action) => {
    setPendingAction(action);
    setReference('');
    setReason('');
    setError('');
  };

  const closeDialog = () => {
    if (saving) return;
    setPendingAction(null);
    setError('');
  };

  const execute = async () => {
    if (!pendingAction || saving) return;

    setSaving(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/payouts/${encodeURIComponent(payout.id)}/${pendingAction}`,
        {
          method: 'POST',
          body:
            pendingAction === 'mark-paid'
              ? { reference: reference.trim() }
              : { reason: reason.trim() },
        }
      );

      if (!payload?.payout) {
        throw new Error('The API returned an unexpected payout response.');
      }

      setSaving(false);
      setPendingAction(null);
      onUpdated?.(payload.payout, pendingAction);
      onNotice?.(ACTION_COPY[pendingAction].success);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          'We could not update that payout. Please try again.'
      );
    }
  };

  return (
    <>
      {!canSettle ? (
        emptyText || !canManage ? (
          <p className="text-sm leading-[22px] text-ink-muted">
            {canManage
              ? emptyText
              : 'Your role can view payouts but cannot change them.'}
          </p>
        ) : null
      ) : (
        <div
          className={
            stacked
              ? 'flex flex-col gap-2'
              : 'flex flex-wrap justify-end gap-2'
          }
        >
          {['mark-paid', 'fail'].map((action) => (
            <Button
              key={action}
              variant={ACTION_COPY[action].variant}
              size={size}
              className={stacked ? 'w-full' : ''}
              onClick={() => openAction(action)}
            >
              {ACTION_COPY[action].label}
            </Button>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={closeDialog}
        title={copy?.title || 'Update payout'}
        description={copy?.description}
        confirmLabel={copy?.confirmLabel || 'Update payout'}
        pendingLabel={copy?.pendingLabel}
        tone={copy?.tone || 'default'}
        pending={saving}
        error={error}
        onConfirm={execute}
      >
        {pendingAction === 'mark-paid' ? (
          <FormField
            id={`payout-reference-${payout.id}`}
            label="Settlement reference"
            optional
            hint="Optional reference stored on the payout record."
          >
            {({ id, describedBy }) => (
              <input
                id={id}
                type="text"
                maxLength={200}
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                className="admin-field"
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        ) : null}

        {pendingAction === 'fail' ? (
          <FormField
            id={`payout-reason-${payout.id}`}
            label="Failure reason"
            optional
            hint="Stored on the payout record."
          >
            {({ id, describedBy }) => (
              <textarea
                id={id}
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="admin-field h-auto min-h-[112px] resize-y py-3"
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
