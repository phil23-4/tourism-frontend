import { useEffect, useState } from 'react';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  GIFT_CARD_EMAIL_MAX_LENGTH,
  GIFT_CARD_NAME_MAX_LENGTH,
  canEditGiftCard,
  giftCardDateTimeLocalValue,
  giftCardErrorMessage,
  giftCardMetadataText,
  giftCardReferenceId,
  validateGiftCardUpdateInput,
} from '../../lib/gift-cards';

function formFromGiftCard(giftCard) {
  return {
    recipientName: giftCard?.recipientName || '',
    recipientEmail: giftCard?.recipientEmail || '',
    purchaserName: giftCard?.purchaserName || '',
    purchaserEmail: giftCard?.purchaserEmail || '',
    issuedTo: giftCardReferenceId(giftCard?.issuedTo),
    expiresAt: giftCardDateTimeLocalValue(giftCard?.expiresAt),
    metadata: giftCardMetadataText(giftCard?.metadata),
  };
}

export default function GiftCardEditForm({ giftCard, onSaved, onUnauthorized }) {
  const [form, setForm] = useState(() => formFromGiftCard(giftCard));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(formFromGiftCard(giftCard));
    setErrors({});
    setError('');
  }, [giftCard]);

  if (!canEditGiftCard(giftCard)) return null;

  const update = (field) => (event) => {
    const next = event.target.value;
    setForm((current) => ({ ...current, [field]: next }));
    setErrors((current) =>
      current[field] ? { ...current, [field]: undefined } : current
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!giftCard?.id || saving) return;

    setError('');
    const validation = validateGiftCardUpdateInput({
      recipientName: form.recipientName,
      recipientEmail: form.recipientEmail,
      purchaserName: form.purchaserName,
      purchaserEmail: form.purchaserEmail,
      issuedTo: form.issuedTo,
      expiresAt: form.expiresAt || null,
      metadata: form.metadata,
    });

    setErrors(validation.errors);
    if (!validation.valid) return;

    setSaving(true);

    try {
      const payload = await adminRequest(
        `/api/admin/gift-cards/${encodeURIComponent(giftCard.id)}`,
        { method: 'PATCH', body: validation.value }
      );

      if (!payload?.giftCard) {
        throw new Error('The API returned an unexpected gift card response.');
      }

      onSaved?.(payload.giftCard);
    } catch (requestError) {
      if (requestError?.status === 401) {
        await onUnauthorized?.();
        return;
      }

      if (requestError?.errors && typeof requestError.errors === 'object') {
        setErrors(requestError.errors);
      }

      setError(
        giftCardErrorMessage(
          requestError,
          'We could not update this gift card. Please try again.'
        )
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="gift-card-edit-heading"
    >
      <h2 id="gift-card-edit-heading" className="text-lg font-semibold">
        Edit gift card
      </h2>
      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
        Change the recipient, purchaser, assigned user, expiry or metadata.
        Amount, currency, code and status are fixed by the API.
      </p>

      {error ? (
        <InlineMessage tone="error" className="mt-4">
          {error}
        </InlineMessage>
      ) : null}

      <form onSubmit={submit} noValidate className="mt-4 space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            id="gift-card-edit-recipient-name"
            label="Recipient name"
            optional
            error={errors.recipientName}
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                value={form.recipientName}
                onChange={update('recipientName')}
                maxLength={GIFT_CARD_NAME_MAX_LENGTH}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="gift-card-edit-recipient-email"
            label="Recipient email"
            optional
            error={errors.recipientEmail}
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="email"
                value={form.recipientEmail}
                onChange={update('recipientEmail')}
                maxLength={GIFT_CARD_EMAIL_MAX_LENGTH}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="gift-card-edit-purchaser-name"
            label="Purchaser name"
            optional
            error={errors.purchaserName}
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                value={form.purchaserName}
                onChange={update('purchaserName')}
                maxLength={GIFT_CARD_NAME_MAX_LENGTH}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="gift-card-edit-purchaser-email"
            label="Purchaser email"
            optional
            error={errors.purchaserEmail}
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="email"
                value={form.purchaserEmail}
                onChange={update('purchaserEmail')}
                maxLength={GIFT_CARD_EMAIL_MAX_LENGTH}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="gift-card-edit-issued-to"
            label="Issued to user id"
            optional
            error={errors.issuedTo}
            hint="Optional 24-character hex user id. Leave blank to clear."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                value={form.issuedTo}
                onChange={update('issuedTo')}
                autoComplete="off"
                spellCheck={false}
                className="admin-field font-mono text-[13px]"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="gift-card-edit-expires"
            label="Expires"
            optional
            error={errors.expiresAt}
            hint="Your local time. Leave blank to clear the expiry."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="datetime-local"
                value={form.expiresAt}
                onChange={update('expiresAt')}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>

        <FormField
          id="gift-card-edit-metadata"
          label="Metadata"
          optional
          error={errors.metadata}
          hint="Optional JSON object. Leave blank to clear the metadata."
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              rows={4}
              value={form.metadata}
              onChange={update('metadata')}
              placeholder='{"campaign":"summer"}'
              spellCheck={false}
              className="admin-field font-mono text-[13px]"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <Button type="submit" size="sm" loading={saving}>
          Save changes
        </Button>
      </form>
    </section>
  );
}
