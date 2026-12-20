import { useEffect, useState } from 'react';
import { Button, FilterChips, FormField } from '../ui';
import {
  DEPOSIT_SCHEDULE_STATUSES,
  DEPOSIT_SCHEDULE_STATUS_LABELS,
  validateDepositScheduleListQuery,
} from '../../lib/deposit-schedules';

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  ...DEPOSIT_SCHEDULE_STATUSES.map((status) => ({
    value: status,
    label: DEPOSIT_SCHEDULE_STATUS_LABELS[status],
  })),
];

export default function DepositScheduleFilters({
  value,
  onChange,
  onClear,
  disabled = false,
}) {
  const [booking, setBooking] = useState(value.booking || '');
  const [dueBefore, setDueBefore] = useState(value.dueBefore || '');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setBooking(value.booking || '');
    setDueBefore(value.dueBefore || '');
  }, [value.booking, value.dueBefore]);

  const apply = (event) => {
    event.preventDefault();

    if (disabled) return;

    const validation = validateDepositScheduleListQuery({
      ...value,
      booking,
      dueBefore,
    });
    const nextErrors = {};

    if (validation.errors.booking) {
      nextErrors.booking = validation.errors.booking;
    }
    if (validation.errors.dueBefore) {
      nextErrors.dueBefore = validation.errors.dueBefore;
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    onChange({
      ...value,
      booking: booking.trim(),
      dueBefore: dueBefore.trim(),
    });
  };

  const clear = () => {
    setErrors({});
    onClear?.();
  };

  return (
    <form onSubmit={apply} className="space-y-5" noValidate>
      <div>
        <p className="mb-2 text-[13px] font-medium text-ink-soft">Status</p>
        <FilterChips
          label="Filter deposit schedules by status"
          options={STATUS_OPTIONS}
          value={value.status || ''}
          onChange={(status) => {
            if (!disabled) onChange({ ...value, status });
          }}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="deposit-schedule-booking-filter"
          label="Booking ID"
          error={errors.booking}
          hint="24-character booking ObjectId."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="text"
              value={booking}
              onChange={(event) => {
                setBooking(event.target.value);
                if (errors.booking) {
                  setErrors((current) => ({ ...current, booking: undefined }));
                }
              }}
              className="admin-field font-mono"
              placeholder="e.g. 64b7c0f2a1b2c3d4e5f60718"
              spellCheck={false}
              autoComplete="off"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="deposit-schedule-due-before-filter"
          label="Balance due before"
          error={errors.dueBefore}
          hint="Includes schedules whose balance is due on or before the end of that day."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="date"
              value={dueBefore}
              onChange={(event) => {
                setDueBefore(event.target.value);
                if (errors.dueBefore) {
                  setErrors((current) => ({
                    ...current,
                    dueBefore: undefined,
                  }));
                }
              }}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" loading={disabled}>
          Apply filters
        </Button>
        <Button type="button" variant="soft" size="sm" onClick={clear}>
          Clear filters
        </Button>
      </div>
    </form>
  );
}
