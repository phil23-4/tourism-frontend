import { useState } from 'react';
import { clientRequest } from '../../lib/client-request';
import {
  canCompleteBooking,
  canConfirmBooking,
  canMarkNoShow,
  isHoldExpired,
} from '../../lib/bookings';

const ACTION_COPY = {
  confirm: {
    label: 'Confirm booking',
    title: 'Confirm this booking?',
    description:
      'This clears the hold and marks the places as confirmed. No payment is collected online yet.',
    confirmLabel: 'Confirm booking',
    buttonClass: 'btn-dark btn-sm',
  },
  complete: {
    label: 'Mark completed',
    title: 'Mark this booking as completed?',
    description:
      'This records that the activity has finished. The traveller can review the tour once the activity end date has passed.',
    confirmLabel: 'Mark completed',
    buttonClass: 'btn-outline btn-sm',
  },
  'no-show': {
    label: 'Mark no-show',
    title: 'Mark this booking as a no-show?',
    description: 'The traveller did not attend this activity.',
    confirmLabel: 'Mark no-show',
    buttonClass:
      'btn-outline btn-sm border-[#e3bdb5] text-[#8f2d1e] hover:bg-[#fdf3f0]',
  },
};

export default function AdminBookingActions({ booking, onUpdated }) {
  const [pendingAction, setPendingAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const actions = [];
  if (canConfirmBooking(booking)) actions.push('confirm');
  if (canCompleteBooking(booking?.status)) actions.push('complete');
  if (canMarkNoShow(booking?.status)) actions.push('no-show');

  if (actions.length === 0) return null;

  const execute = async () => {
    if (!pendingAction || saving) return;

    if (pendingAction === 'confirm' && isHoldExpired(booking)) {
      setError('The hold has expired, so this booking can no longer be confirmed.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = await clientRequest(
        `/api/admin/bookings/${booking.id}/${pendingAction}`,
        { method: 'POST' }
      );
      setPendingAction(null);
      onUpdated?.(payload.booking);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  if (pendingAction) {
    const copy = ACTION_COPY[pendingAction];

    return (
      <div className="w-full rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-4">
        <p className="text-sm font-semibold text-ink">{copy.title}</p>
        <p className="mt-1 text-sm leading-6 text-ink-soft">{copy.description}</p>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={execute}
            className={copy.buttonClass}
            disabled={saving}
          >
            {saving ? 'Updating…' : copy.confirmLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              setPendingAction(null);
              setError('');
            }}
            className="btn-outline btn-sm"
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {actions.map((action) => (
        <button
          key={action}
          type="button"
          onClick={() => {
            setPendingAction(action);
            setError('');
          }}
          className={ACTION_COPY[action].buttonClass}
        >
          {ACTION_COPY[action].label}
        </button>
      ))}
    </div>
  );
}
