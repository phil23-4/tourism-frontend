import { useId, useState } from 'react';
import { clientRequest } from '../../lib/client-request';
import { canCancelBooking } from '../../lib/bookings';

export default function CancelBookingButton({
  booking,
  onCanceled,
  className = '',
  label = 'Cancel booking',
}) {
  const reasonId = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!canCancelBooking(booking?.status)) return null;

  const handleCancel = async () => {
    if (saving) return;

    setSaving(true);
    setError('');

    try {
      const payload = await clientRequest(`/api/bookings/${booking.id}/cancel`, {
        method: 'POST',
        body: { reason },
      });
      setOpen(false);
      setReason('');
      onCanceled?.(payload.booking);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setError('');
        }}
        className={`btn-outline btn-sm ${className}`}
      >
        {label}
      </button>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-[#f0d6d1] bg-[#fdf8f6] p-4">
      <p className="text-sm font-semibold text-ink">Cancel this booking?</p>
      <p className="mt-1 text-sm leading-6 text-ink-soft">
        This releases your places immediately, and an in-progress payment will
        be cancelled. It cannot be undone from your account.
      </p>

      <label htmlFor={reasonId} className="label mt-4">
        Reason <span className="font-normal text-ink-muted">(optional)</span>
      </label>
      <textarea
        id={reasonId}
        rows={2}
        maxLength={500}
        value={reason}
        onChange={(event) => {
          setReason(event.target.value);
          setError('');
        }}
        className="field resize-y"
        placeholder="Tell us why you need to cancel"
      />

      {error ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCancel}
          className="btn-dark btn-sm bg-[#8f2d1e] hover:bg-[#7a2619]"
          disabled={saving}
          aria-busy={saving}
        >
          {saving ? 'Cancelling…' : 'Confirm cancellation'}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError('');
          }}
          className="btn-outline btn-sm"
          disabled={saving}
        >
          Keep booking
        </button>
      </div>
    </div>
  );
}
