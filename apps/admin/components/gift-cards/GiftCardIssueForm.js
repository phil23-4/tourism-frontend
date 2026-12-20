import { useState } from 'react';
import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  GIFT_CARD_CODE_MAX_LENGTH,
  GIFT_CARD_CURRENCIES,
  GIFT_CARD_EMAIL_MAX_LENGTH,
  GIFT_CARD_NAME_MAX_LENGTH,
  giftCardErrorMessage,
  validateGiftCardIssueInput,
} from '../../lib/gift-cards';

const EMPTY_FORM = {
  amountMinor: '',
  currency: 'USD',
  code: '',
  recipientName: '',
  recipientEmail: '',
  purchaserName: '',
  purchaserEmail: '',
  expiresAt: '',
  issuedTo: '',
  metadata: '',
};

const METADATA_PLACEHOLDER = '{"campaign":"summer"}';

export default function GiftCardIssueForm({ onIssued, onUnauthorized }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => {
    const next = event.target.value;
    setForm((current) => ({ ...current, [field]: next }));
    setErrors((current) =>
      current[field] ? { ...current, [field]: undefined } : current
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setError('');
    const validation = validateGiftCardIssueInput({
      amountMinor: form.amountMinor,
      currency: form.currency,
      code: form.code || null,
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

    setSubmitting(true);

    try {
      const payload = await adminRequest('/api/admin/gift-cards', {
        method: 'POST',
        body: validation.value,
      });

      if (!payload?.giftCard) {
        throw new Error('The API returned an unexpected gift card response.');
      }

      setForm(EMPTY_FORM);
      setErrors({});
      onIssued?.(payload.giftCard);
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
          'We could not issue that gift card. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const previewMinor = Number(form.amountMinor);
  const validPreview =
    form.amountMinor !== '' &&
    Number.isSafeInteger(previewMinor) &&
    previewMinor >= 1;
  const amountHint = validPreview
    ? `This issues ${formatMinorAmount(previewMinor, form.currency)}.`
    : 'Enter the amount in minor units — for example 2500 is 25.00.';

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="gift-card-issue-heading"
    >
      <h2 id="gift-card-issue-heading" className="text-lg font-semibold">
        Issue a gift card
      </h2>
      <p className="mt-1 max-w-3xl text-[13px] leading-[18px] text-ink-muted">
        Issuing creates the card, its starting balance and an issue
        transaction. The amount, currency and code cannot be changed after the
        card is issued.
      </p>

      {error ? (
        <InlineMessage tone="error" className="mt-4">
          {error}
        </InlineMessage>
      ) : null}

      <form onSubmit={submit} noValidate className="mt-4 space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <FormField
            id="gift-card-issue-amount"
            label="Amount (minor units)"
            required
            error={errors.amountMinor}
            hint={amountHint}
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={form.amountMinor}
                onChange={update('amountMinor')}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="gift-card-issue-currency"
            label="Currency"
            required
            error={errors.currency}
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={form.currency}
                onChange={update('currency')}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              >
                {GIFT_CARD_CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="gift-card-issue-code"
            label="Code"
            optional
            error={errors.code}
            hint={`4–${GIFT_CARD_CODE_MAX_LENGTH} letters, numbers, underscores or hyphens. Leave blank to generate a code. Codes are stored uppercase.`}
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                value={form.code}
                onChange={update('code')}
                maxLength={GIFT_CARD_CODE_MAX_LENGTH}
                autoComplete="off"
                className="admin-field font-mono uppercase"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="gift-card-issue-recipient-name"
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
            id="gift-card-issue-recipient-email"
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
            id="gift-card-issue-expires"
            label="Expires"
            optional
            error={errors.expiresAt}
            hint="Your local time. Leave blank for a gift card that does not expire."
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

          <FormField
            id="gift-card-issue-purchaser-name"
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
            id="gift-card-issue-purchaser-email"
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
            id="gift-card-issue-issued-to"
            label="Issued to user id"
            optional
            error={errors.issuedTo}
            hint="Optional 24-character hex user id. Leave blank for an unassigned card."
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
        </div>

        <FormField
          id="gift-card-issue-metadata"
          label="Metadata"
          optional
          error={errors.metadata}
          hint="Optional JSON object stored with the gift card."
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              rows={3}
              value={form.metadata}
              onChange={update('metadata')}
              placeholder={METADATA_PLACEHOLDER}
              spellCheck={false}
              className="admin-field font-mono text-[13px]"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <Button type="submit" loading={submitting}>
          Issue gift card
        </Button>
      </form>
    </section>
  );
}
