import { useEffect, useState } from 'react';
import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  GIFT_CARD_VOID_REASON_MAX_LENGTH,
  giftCardErrorMessage,
  validateGiftCardVoidInput,
} from '../../lib/gift-cards';

export default function GiftCardVoidDialog({
  open,
  giftCard,
  onClose,
  onVoided,
  onUnauthorized,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason('');
    setError('');
  }, [open]);

  const balanceLabel = formatMinorAmount(
    giftCard?.balanceMinor ?? 0,
    giftCard?.currency || 'USD'
  );

  const confirmVoid = async () => {
    if (!giftCard?.id || pending) return;

    const validation = validateGiftCardVoidInput({ reason });
    if (!validation.valid) {
      setError(Object.values(validation.errors)[0]);
      return;
    }

    setPending(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/gift-cards/${encodeURIComponent(giftCard.id)}/void`,
        { method: 'POST', body: validation.value }
      );

      if (!payload?.giftCard) {
        throw new Error('The API returned an unexpected gift card response.');
      }

      setPending(false);
      onVoided?.(payload.giftCard);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setPending(false);
        await onUnauthorized?.();
        return;
      }

      setPending(false);
      setError(
        giftCardErrorMessage(
          requestError,
          'We could not void this gift card. Please try again.'
        )
      );
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onClose={() => {
        if (pending) return;
        onClose?.();
      }}
      title="Void this gift card?"
      description={`Voiding sets the remaining balance (${balanceLabel}) to zero and cannot be undone. The card can no longer be redeemed, edited or voided.`}
      confirmLabel="Void gift card"
      pendingLabel="Voiding…"
      tone="danger"
      pending={pending}
      error={error}
      onConfirm={confirmVoid}
    >
      <FormField
        id="gift-card-void-reason"
        label="Reason"
        optional
        hint={`Stored on the gift card record. Up to ${GIFT_CARD_VOID_REASON_MAX_LENGTH} characters.`}
      >
        {({ id, describedBy }) => (
          <textarea
            id={id}
            rows={3}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (error) setError('');
            }}
            maxLength={GIFT_CARD_VOID_REASON_MAX_LENGTH}
            className="admin-field"
            aria-describedby={describedBy}
          />
        )}
      </FormField>
    </ConfirmDialog>
  );
}
