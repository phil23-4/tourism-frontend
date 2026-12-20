import { useEffect, useState } from 'react';
import { Button, FormField } from '../ui';
import {
  EMPTY_GIFT_CARD_FILTERS,
  GIFT_CARD_CURRENCIES,
  GIFT_CARD_SEARCH_MAX_LENGTH,
  GIFT_CARD_STATUSES,
  GIFT_CARD_STATUS_LABELS,
} from '../../lib/gift-cards';

export default function GiftCardFilters({ value, onApply, loading = false }) {
  const [draft, setDraft] = useState(value || EMPTY_GIFT_CARD_FILTERS);

  useEffect(() => {
    setDraft(value || EMPTY_GIFT_CARD_FILTERS);
  }, [value]);

  const update = (field) => (event) => {
    const next = event.target.value;
    setDraft((current) => ({ ...current, [field]: next }));
  };

  const submit = (event) => {
    event.preventDefault();
    onApply?.({
      search: draft.search.trim(),
      status: draft.status,
      currency: draft.currency,
    });
  };

  const clear = () => {
    setDraft(EMPTY_GIFT_CARD_FILTERS);
    onApply?.(EMPTY_GIFT_CARD_FILTERS);
  };

  return (
    <form
      onSubmit={submit}
      className="admin-panel p-5 sm:p-6"
      aria-label="Filter gift cards"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 xl:items-end">
        <FormField id="gift-card-filter-search" label="Search">
          {({ id, describedBy }) => (
            <input
              id={id}
              type="search"
              value={draft.search}
              onChange={update('search')}
              maxLength={GIFT_CARD_SEARCH_MAX_LENGTH}
              placeholder="Code, recipient or purchaser"
              className="admin-field"
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField id="gift-card-filter-status" label="Status">
          {({ id }) => (
            <select
              id={id}
              value={draft.status}
              onChange={update('status')}
              className="admin-field"
            >
              <option value="">All statuses</option>
              {GIFT_CARD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {GIFT_CARD_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField id="gift-card-filter-currency" label="Currency">
          {({ id }) => (
            <select
              id={id}
              value={draft.currency}
              onChange={update('currency')}
              className="admin-field"
            >
              <option value="">All currencies</option>
              {GIFT_CARD_CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <div className="flex flex-wrap gap-2">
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
