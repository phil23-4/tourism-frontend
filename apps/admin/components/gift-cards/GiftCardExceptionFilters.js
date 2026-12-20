import { useEffect, useState } from 'react';
import { Button, FormField } from '../ui';
import {
  EMPTY_GIFT_CARD_EXCEPTION_FILTERS,
  GIFT_CARD_EXCEPTION_STATUSES,
  GIFT_CARD_EXCEPTION_STATUS_LABELS,
  isGiftCardObjectId,
} from '../../lib/gift-cards';

export default function GiftCardExceptionFilters({
  value,
  onApply,
  loading = false,
}) {
  const [draft, setDraft] = useState(
    value || EMPTY_GIFT_CARD_EXCEPTION_FILTERS
  );
  const [orderError, setOrderError] = useState('');

  useEffect(() => {
    setDraft(value || EMPTY_GIFT_CARD_EXCEPTION_FILTERS);
    setOrderError('');
  }, [value]);

  const submit = (event) => {
    event.preventDefault();

    const order = draft.order.trim();
    if (order && !isGiftCardObjectId(order)) {
      setOrderError('Enter a 24-character hex order id, or leave it blank');
      return;
    }

    setOrderError('');
    onApply?.({ status: draft.status, order });
  };

  const clear = () => {
    setDraft(EMPTY_GIFT_CARD_EXCEPTION_FILTERS);
    setOrderError('');
    onApply?.(EMPTY_GIFT_CARD_EXCEPTION_FILTERS);
  };

  return (
    <form
      onSubmit={submit}
      className="admin-panel p-5 sm:p-6"
      aria-label="Filter gift card exceptions"
      noValidate
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 xl:items-end">
        <FormField id="gift-card-exception-filter-status" label="Status">
          {({ id }) => (
            <select
              id={id}
              value={draft.status}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  status: event.target.value,
                }))
              }
              className="admin-field"
            >
              <option value="">All statuses</option>
              {GIFT_CARD_EXCEPTION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {GIFT_CARD_EXCEPTION_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="gift-card-exception-filter-order"
          label="Order id"
          optional
          error={orderError}
          hint="Optional 24-character hex gift-card order id."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="text"
              value={draft.order}
              onChange={(event) => {
                setDraft((current) => ({
                  ...current,
                  order: event.target.value,
                }));
                if (orderError) setOrderError('');
              }}
              autoComplete="off"
              spellCheck={false}
              className="admin-field font-mono text-[13px]"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <div className="flex flex-wrap gap-2 xl:col-span-2">
          <Button type="submit" size="sm" loading={loading}>
            Apply filters
          </Button>
          <Button type="button" size="sm" variant="soft" onClick={clear}>
            Clear filters
          </Button>
        </div>
      </div>
    </form>
  );
}
