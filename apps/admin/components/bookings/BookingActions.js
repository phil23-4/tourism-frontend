import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAdminCan } from '../AdminPermissionContext';
import { Button, ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  availableBookingActions,
  canConfirmBooking,
  isHoldExpired,
} from '../../lib/bookings';

const ACTION_COPY = {
  confirm: {
    label: 'Confirm booking',
    variant: 'accent',
    title: 'Confirm this booking?',
    description:
      'This clears the hold and marks the places as confirmed. No payment is collected here.',
    confirmLabel: 'Confirm booking',
    pendingLabel: 'Confirming booking…',
    tone: 'accent',
  },
  complete: {
    label: 'Mark completed',
    variant: 'secondary',
    title: 'Mark this booking as completed?',
    description:
      'This records that the activity has finished. The traveller can review the tour once the activity end date has passed.',
    confirmLabel: 'Mark completed',
    pendingLabel: 'Marking completed…',
    tone: 'default',
  },
  'no-show': {
    label: 'Mark no-show',
    variant: 'danger-subtle',
    title: 'Mark this booking as a no-show?',
    description: 'The traveller did not attend this activity.',
    confirmLabel: 'Mark no-show',
    pendingLabel: 'Marking no-show…',
    tone: 'danger',
  },
  cancel: {
    label: 'Cancel booking',
    variant: 'danger-subtle',
    title: 'Cancel this booking?',
    description:
      'This releases any held places and cancels an in-flight payment. If the booking was paid, a refund is started according to its cancellation policy. This cannot be undone.',
    confirmLabel: 'Cancel booking',
    pendingLabel: 'Cancelling booking…',
    tone: 'danger',
  },
};

export default function BookingActions({
  booking,
  onUpdated,
  stacked = false,
  size = 'sm',
  emptyText = '',
}) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canManage = useAdminCan(['manageBookings']);

  const actions = canManage ? availableBookingActions(booking) : [];
  const copy = pendingAction ? ACTION_COPY[pendingAction] : null;

  const openAction = (action) => {
    setPendingAction(action);
    setReason('');
    setError('');
  };

  const closeDialog = () => {
    if (saving) return;
    setPendingAction(null);
    setReason('');
    setError('');
  };

  const execute = async () => {
    if (!pendingAction || saving) return;

    if (
      pendingAction === 'confirm' &&
      booking?.status === 'pending' &&
      !canConfirmBooking(booking)
    ) {
      setError(
        isHoldExpired(booking)
          ? 'The hold has expired, so this booking can no longer be confirmed.'
          : 'That booking can no longer be confirmed.'
      );
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/bookings/${encodeURIComponent(booking.id)}/${pendingAction}`,
        {
          method: 'POST',
          body: pendingAction === 'cancel' ? { reason: reason.trim() } : undefined,
        }
      );

      if (!payload?.booking) {
        throw new Error('The API returned an unexpected booking response.');
      }

      setSaving(false);
      setPendingAction(null);
      setReason('');
      onUpdated?.(payload.booking, pendingAction);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.errorCode === 'BOOKING_HOLD_EXPIRED'
          ? 'The hold has expired, so this booking can no longer be confirmed.'
          : requestError?.message ||
              'We could not update that booking. Please try again.'
      );
    }
  };

  return (
    <>
      {actions.length === 0 ? (
        emptyText || !canManage ? (
          <p className="text-sm leading-[22px] text-ink-muted">
            {canManage
              ? emptyText
              : 'Your role can view bookings but cannot change them.'}
          </p>
        ) : null
      ) : (
        <div
          className={
            stacked ? 'flex flex-col gap-2' : 'flex flex-wrap justify-end gap-2'
          }
        >
          {actions.map((action) => (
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
        title={copy?.title || 'Update booking'}
        description={copy?.description}
        confirmLabel={copy?.confirmLabel || 'Update booking'}
        pendingLabel={copy?.pendingLabel}
        tone={copy?.tone || 'default'}
        pending={saving}
        error={error}
        onConfirm={execute}
      >
        {pendingAction === 'cancel' ? (
          <FormField
            id={`cancel-reason-${booking?.id || 'booking'}`}
            label="Cancellation reason"
            optional
            hint="Stored on the booking record. Leave blank to use the administrator default."
          >
            {({ id, describedBy }) => (
              <textarea
                id={id}
                aria-describedby={describedBy}
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="admin-field h-auto min-h-[112px] resize-y py-3"
                placeholder="Why is this booking being cancelled?"
              />
            )}
          </FormField>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
