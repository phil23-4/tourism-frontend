import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  EMPTY_PROMO_CODE_FORM,
  PROMO_CURRENCIES,
  PROMO_DISCOUNT_TYPES,
  PROMO_DISCOUNT_TYPE_LABELS,
  promoCodeErrorMessage,
  toFormValues,
  validatePromoCodeForm,
} from '../../lib/promo-codes';

const CHECKBOX_CLASS =
  'mt-0.5 h-4 w-4 shrink-0 rounded border-field text-ink focus:ring-2 focus:ring-ink/20';

export default function PromoCodeForm({
  mode = 'create',
  promoCode = null,
  onSaved,
  onCancel,
}) {
  const router = useRouter();
  const editing = mode === 'edit';
  const [form, setForm] = useState(() =>
    editing && promoCode
      ? toFormValues(promoCode)
      : { ...EMPTY_PROMO_CODE_FORM }
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError('');
  };

  const updateDiscountType = (value) => {
    setForm((current) => ({
      ...current,
      discountType: value,
      ...(value === 'fixed' ? { maxDiscountMinor: '' } : {}),
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next.discountType;
      delete next.maxDiscountMinor;
      return next;
    });
    setFormError('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validatePromoCodeForm(form, { mode });

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError(
        Object.values(validation.errors)[0] ||
          'Check the promotion code details.'
      );
      return;
    }

    setSaving(true);
    setErrors({});
    setFormError('');

    try {
      const payload = await adminRequest(
        editing
          ? `/api/admin/promo-codes/${encodeURIComponent(promoCode?.id || '')}`
          : '/api/admin/promo-codes',
        {
          method: editing ? 'PATCH' : 'POST',
          body: validation.value,
        }
      );

      if (!payload?.promoCode) {
        throw new Error(
          'The API returned an unexpected promotion code response.'
        );
      }

      setSaving(false);
      onSaved?.(payload.promoCode, mode);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      if (requestError?.errors && typeof requestError.errors === 'object') {
        setErrors(requestError.errors);
      }

      setFormError(
        promoCodeErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not save that promotion code. Please try again.'
        )
      );
      setSaving(false);
    }
  };

  const percentage = form.discountType === 'percentage';

  return (
    <form
      onSubmit={onSubmit}
      className="admin-panel p-5 sm:p-6"
      noValidate
      aria-labelledby="promo-code-form-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="admin-eyebrow">
            {editing ? 'Edit promotion code' : 'New promotion code'}
          </p>
          <h2
            id="promo-code-form-heading"
            className="mt-1 text-lg font-semibold"
          >
            {editing
              ? `${promoCode?.code || form.code || 'Promotion code'}`
              : 'Create a promotion code'}
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
            Discounts apply at checkout. Fixed discounts and spend or cap
            amounts are stored in minor units (for example 500 = 5.00).
          </p>
        </div>
        {editing ? (
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Code
            </p>
            <p className="mt-1.5 font-mono text-sm font-semibold text-ink">
              {promoCode?.code || form.code}
            </p>
            <p className="mt-1 text-[12px] text-ink-muted">
              Codes cannot be renamed.
            </p>
          </div>
        ) : null}
      </div>

      {formError ? (
        <InlineMessage tone="error" className="mt-4">
          {formError}
        </InlineMessage>
      ) : null}

      <div className="mt-5 grid max-w-[880px] gap-5 md:grid-cols-2">
        {!editing ? (
          <FormField
            id="promo-code-code"
            label="Code"
            error={errors.code}
            required
            hint="3–50 letters, numbers, underscores or hyphens. Saved in uppercase; must be unique."
          >
            {({ id, describedBy, invalid, required }) => (
              <input
                id={id}
                name="code"
                type="text"
                autoComplete="off"
                required={required}
                value={form.code}
                onChange={(event) => updateField('code', event.target.value)}
                className="admin-field font-mono uppercase"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        ) : (
          <div className="hidden md:block" aria-hidden="true" />
        )}

        <FormField
          id="promo-code-description"
          label="Description"
          error={errors.description}
          optional
          hint={`${form.description.length}/${500} characters`}
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              name="description"
              rows={3}
              value={form.description}
              onChange={(event) =>
                updateField('description', event.target.value)
              }
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="promo-code-discount-type"
          label="Discount type"
          error={errors.discountType}
          required
        >
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              name="discountType"
              value={form.discountType}
              onChange={(event) => updateDiscountType(event.target.value)}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            >
              {PROMO_DISCOUNT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {PROMO_DISCOUNT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="promo-code-value"
          label={percentage ? 'Percentage (1–100)' : 'Discount value (minor units)'}
          error={errors.value}
          required
          hint={
            percentage
              ? 'Whole number between 1 and 100.'
              : 'Whole number of minor units, for example 500 = 5.00.'
          }
        >
          {({ id, describedBy, invalid, required }) => (
            <input
              id={id}
              name="value"
              type="number"
              inputMode="numeric"
              min="1"
              max={percentage ? '100' : undefined}
              step="1"
              required={required}
              value={form.value}
              onChange={(event) => updateField('value', event.target.value)}
              className="admin-field tabular-nums"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="promo-code-currency"
          label="Currency"
          error={errors.currency}
          required
        >
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              name="currency"
              value={form.currency}
              onChange={(event) => updateField('currency', event.target.value)}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            >
              {PROMO_CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="promo-code-min-spend"
          label="Minimum spend (minor units)"
          error={errors.minSpendMinor}
          optional
          hint="Leave blank or enter 0 for no minimum spend."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="minSpendMinor"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={form.minSpendMinor}
              onChange={(event) =>
                updateField('minSpendMinor', event.target.value)
              }
              className="admin-field tabular-nums"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="promo-code-max-discount"
          label="Maximum discount (minor units)"
          error={errors.maxDiscountMinor}
          optional
          hint={
            percentage
              ? 'Caps a percentage discount. Leave blank for no cap.'
              : 'Only available for percentage promotions.'
          }
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="maxDiscountMinor"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              disabled={!percentage}
              value={percentage ? form.maxDiscountMinor : ''}
              onChange={(event) =>
                updateField('maxDiscountMinor', event.target.value)
              }
              className="admin-field tabular-nums"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="promo-code-usage-limit"
          label="Total usage limit"
          error={errors.usageLimit}
          optional
          hint="Leave blank for unlimited total uses."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="usageLimit"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={form.usageLimit}
              onChange={(event) =>
                updateField('usageLimit', event.target.value)
              }
              className="admin-field tabular-nums"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="promo-code-per-user-limit"
          label="Per-user limit"
          error={errors.perUserLimit}
          optional
          hint="Leave blank for no per-account limit."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="perUserLimit"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={form.perUserLimit}
              onChange={(event) =>
                updateField('perUserLimit', event.target.value)
              }
              className="admin-field tabular-nums"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="promo-code-valid-from"
          label="Valid from"
          error={errors.validFrom}
          optional
          hint="Local time. Leave blank to start immediately."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="validFrom"
              type="datetime-local"
              value={form.validFrom}
              onChange={(event) => updateField('validFrom', event.target.value)}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="promo-code-valid-until"
          label="Valid until"
          error={errors.validUntil}
          optional
          hint="Local time. Leave blank for no expiry."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="validUntil"
              type="datetime-local"
              value={form.validUntil}
              onChange={(event) =>
                updateField('validUntil', event.target.value)
              }
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <div className="md:col-span-2">
          <FormField
            id="promo-code-tours"
            label="Tour scope"
            error={errors.appliesToTours}
            optional
            hint="Comma-separated 24-character hexadecimal tour IDs. Leave blank to apply to every tour."
          >
            {({ id, describedBy, invalid }) => (
              <textarea
                id={id}
                name="appliesToTours"
                rows={2}
                value={form.appliesToTours}
                onChange={(event) =>
                  updateField('appliesToTours', event.target.value)
                }
                className="admin-field font-mono"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>

        <div className="md:col-span-2 grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-2 text-sm text-ink-soft">
            <input
              id="promo-code-first-booking"
              type="checkbox"
              checked={form.firstBookingOnly}
              onChange={(event) =>
                updateField('firstBookingOnly', event.target.checked)
              }
              className={CHECKBOX_CLASS}
            />
            <span>
              <span className="block font-medium text-ink-soft">
                First booking only
              </span>
              <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-muted">
                Only travellers with no previous booking can redeem the code.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2 text-sm text-ink-soft">
            <input
              id="promo-code-active"
              type="checkbox"
              checked={form.active}
              onChange={(event) => updateField('active', event.target.checked)}
              className={CHECKBOX_CLASS}
            />
            <span>
              <span className="block font-medium text-ink-soft">Active</span>
              <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-muted">
                Inactive codes cannot be redeemed. Tick to reactivate.
              </span>
            </span>
          </label>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-line-soft pt-5 sm:flex-row">
        <Button type="submit" loading={saving}>
          {editing ? 'Save changes' : 'Create promo code'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
