import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  depositScheduleErrorMessage,
  validateDepositScheduleCreateInput,
} from '../../lib/deposit-schedules';

const EMPTY_FORM = {
  booking: '',
  depositPercentage: '',
  balanceDueAt: '',
};

export default function DepositScheduleCreateForm({ onCreated }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const updateField = (field, nextValue) => {
    setForm((current) => ({ ...current, [field]: nextValue }));
    setFormError('');

    if (errors[field]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[field];
        return next;
      });
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setFormError('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validateDepositScheduleCreateInput(form, {
      now: new Date(),
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError('');
      return;
    }

    setErrors({});
    setFormError('');
    setSaving(true);

    try {
      const payload = await adminRequest('/api/admin/deposit-schedules', {
        method: 'POST',
        body: validation.value,
      });

      if (!payload?.schedule?.id) {
        throw new Error(
          'The API returned an unexpected deposit schedule response.'
        );
      }

      setSaving(false);
      setForm(EMPTY_FORM);
      setErrors({});
      onCreated?.(payload.schedule);
    } catch (error) {
      if (error?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      if (error?.errors && typeof error.errors === 'object') {
        setErrors(error.errors);
      }

      setFormError(
        depositScheduleErrorMessage(
          error,
          'We could not create that deposit schedule. Please try again.'
        )
      );
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {formError ? (
        <InlineMessage tone="error">{formError}</InlineMessage>
      ) : null}

      <FormField
        id="deposit-schedule-booking"
        label="Booking ID"
        required
        error={errors.booking}
        hint="The 24-character booking ObjectId. Only pending or confirmed bookings with no successful payment can be scheduled."
      >
        {({ id, describedBy, invalid, required }) => (
          <input
            id={id}
            type="text"
            value={form.booking}
            onChange={(event) => updateField('booking', event.target.value)}
            className="admin-field font-mono"
            placeholder="e.g. 64b7c0f2a1b2c3d4e5f60718"
            spellCheck={false}
            autoComplete="off"
            maxLength={64}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            required={required}
          />
        )}
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="deposit-schedule-percentage"
          label="Deposit percentage"
          required
          error={errors.depositPercentage}
          hint="Whole number from 1 to 99. The API calculates the deposit and balance amounts from the booking total."
        >
          {({ id, describedBy, invalid, required }) => (
            <input
              id={id}
              type="number"
              inputMode="numeric"
              min="1"
              max="99"
              step="1"
              value={form.depositPercentage}
              onChange={(event) =>
                updateField('depositPercentage', event.target.value)
              }
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              required={required}
            />
          )}
        </FormField>

        <FormField
          id="deposit-schedule-balance-due"
          label="Balance due"
          optional
          error={errors.balanceDueAt}
          hint="Optional. Must be now or later and no later than the departure date. Defaults to seven days before departure."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="datetime-local"
              value={form.balanceDueAt}
              onChange={(event) =>
                updateField('balanceDueAt', event.target.value)
              }
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={saving}>
          Create deposit schedule
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={resetForm}
          disabled={saving}
        >
          Clear
        </Button>
      </div>

      <p className="text-[13px] leading-[18px] text-ink-muted">
        A booking can have only one deposit schedule. The deposit amount and
        due-date window are validated by the API.
      </p>
    </form>
  );
}
