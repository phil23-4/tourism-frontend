import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAdminCan } from '../AdminPermissionContext';
import { Button, ConfirmDialog } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  canCancelPayment,
  canCapturePayment,
  canSyncPayment,
} from '../../lib/finance';

const ACTION_COPY = {
  capture: {
    label: 'Capture payment',
    variant: 'accent',
    title: 'Capture this payment?',
    description:
      'This captures the authorised Stripe payment and records the charge against the platform ledger.',
    confirmLabel: 'Capture payment',
    pendingLabel: 'Capturing payment…',
    tone: 'accent',
    success: 'The payment has been captured.',
  },
  sync: {
    label: 'Sync payment',
    variant: 'secondary',
    title: 'Sync payment status?',
    description:
      'Retrieve the latest state from the payment provider and apply it to this payment.',
    confirmLabel: 'Sync payment',
    pendingLabel: 'Syncing payment…',
    tone: 'default',
    success: 'The payment status has been synced.',
  },
  cancel: {
    label: 'Cancel payment',
    variant: 'danger-subtle',
    title: 'Cancel this payment?',
    description:
      'This cancels the in-flight authorization and returns the booking to unpaid so a new payment attempt can start.',
    confirmLabel: 'Cancel payment',
    pendingLabel: 'Cancelling payment…',
    tone: 'danger',
    success: 'The payment has been cancelled.',
  },
};

export default function PaymentActions({
  payment,
  onUpdated,
  onNotice,
  emptyText = '',
}) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canManage = useAdminCan(['managePayments']);

  const actions = [];

  if (canManage && canCapturePayment(payment)) actions.push('capture');
  if (canManage && canSyncPayment(payment)) actions.push('sync');
  if (canManage && canCancelPayment(payment)) actions.push('cancel');

  const copy = pendingAction ? ACTION_COPY[pendingAction] : null;

  const openAction = (action) => {
    setPendingAction(action);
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
        `/api/admin/payments/${encodeURIComponent(
          payment.id
        )}/${pendingAction}`,
        { method: 'POST' }
      );

      if (!payload?.payment) {
        throw new Error('The API returned an unexpected payment response.');
      }

      setSaving(false);
      setPendingAction(null);
      onUpdated?.(payload.payment, pendingAction);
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
          'We could not update that payment. Please try again.'
      );
    }
  };

  return (
    <>
      {actions.length === 0 || !canManage ? (
        emptyText || !canManage ? (
          <p className="text-sm leading-[22px] text-ink-muted">
            {canManage
              ? emptyText
              : 'Your role can view payments but cannot change them.'}
          </p>
        ) : null
      ) : (
        <div className="flex flex-col gap-2">
          {actions.map((action) => (
            <Button
              key={action}
              variant={ACTION_COPY[action].variant}
              size="md"
              className="w-full"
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
        title={copy?.title || 'Update payment'}
        description={copy?.description}
        confirmLabel={copy?.confirmLabel || 'Update payment'}
        pendingLabel={copy?.pendingLabel}
        tone={copy?.tone || 'default'}
        pending={saving}
        error={error}
        onConfirm={execute}
      />
    </>
  );
}
