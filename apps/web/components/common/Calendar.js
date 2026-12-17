import { useMemo, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import {
  addMonths,
  formatMonthLabel,
  getMonthCells,
  parseIsoDate,
  toIsoDate,
} from '../../lib/calendar';

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// Match the API's UTC-based "today" so disabled days cannot be rejected on
// submit. The selected date itself remains a plain YYYY-MM-DD calendar date.
function currentIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function monthIndex(iso) {
  const date = parseIsoDate(iso);
  return date ? date.getFullYear() * 12 + date.getMonth() : null;
}

/**
 * Shared month-grid calendar.
 *
 * `min` / `max` bound selectable dates. Pass `availability` (an array of
 * departures with `departureDate` and `remaining`) to mark which dates can be
 * chosen: offered dates with places are selectable, sold-out dates and dates
 * without a departure are disabled.
 */
export default function Calendar({
  value,
  min,
  max,
  availability = null,
  onSelect,
  onClear,
  showFooter = true,
  className = '',
}) {
  const today = currentIsoDate();

  const availabilityByDate = useMemo(() => {
    if (!Array.isArray(availability)) return null;

    const map = new Map();

    for (const item of availability) {
      const iso = toIsoDate(parseIsoDate(item?.departureDate));
      if (iso) map.set(iso, item);
    }

    return map;
  }, [availability]);

  const availabilityDates = availabilityByDate
    ? Array.from(availabilityByDate.keys()).sort()
    : [];

  const firstAvailableIso =
    availabilityDates.find(
      (iso) => Number(availabilityByDate.get(iso)?.remaining) > 0
    ) || availabilityDates[0];
  const firstBoundIso = min || availabilityDates[0] || null;
  const lastBoundIso =
    max || availabilityDates[availabilityDates.length - 1] || null;

  const initialIso =
    (parseIsoDate(value) && value) || firstAvailableIso || firstBoundIso || today;
  const initialDate = parseIsoDate(initialIso) || new Date();

  const [view, setView] = useState({
    year: initialDate.getFullYear(),
    month: initialDate.getMonth(),
  });

  const minIso = parseIsoDate(min) ? min : null;
  const maxIso = parseIsoDate(max) ? max : null;
  const firstMonth = monthIndex(firstBoundIso);
  const lastMonth = monthIndex(lastBoundIso);
  const viewMonth = view.year * 12 + view.month;
  const canGoPrev = firstMonth == null || viewMonth > firstMonth;
  const canGoNext = lastMonth == null || viewMonth < lastMonth;

  const cells = getMonthCells(view.year, view.month);
  const hasSoldOut =
    availabilityByDate != null &&
    availabilityDates.some(
      (iso) => Number(availabilityByDate.get(iso)?.remaining) <= 0
    );

  const dayState = (iso) => {
    const outOfRange =
      (minIso && iso < minIso) || (maxIso && iso > maxIso);

    if (!availabilityByDate) {
      return { disabled: Boolean(outOfRange), available: false, soldOut: false };
    }

    const info = availabilityByDate.get(iso);
    const available = Boolean(info) && Number(info.remaining) > 0;
    const soldOut = Boolean(info) && !available;

    return {
      disabled: Boolean(outOfRange) || !available,
      available,
      soldOut,
    };
  };

  const todayState = dayState(today);

  return (
    <div className={className}>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setView(addMonths(view.year, view.month, -1))}
          disabled={!canGoPrev}
          aria-label="Previous month"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition hover:bg-[#f7f6f2] hover:text-ink disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeftIcon className="h-4 w-4" aria-hidden="true" />
        </button>

        <p
          className="text-sm font-semibold tracking-[-0.01em] text-ink"
          aria-live="polite"
        >
          {formatMonthLabel(view.year, view.month)}
        </p>

        <button
          type="button"
          onClick={() => setView(addMonths(view.year, view.month, 1))}
          disabled={!canGoNext}
          aria-label="Next month"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition hover:bg-[#f7f6f2] hover:text-ink disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRightIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1" aria-hidden="true">
        {WEEKDAY_LABELS.map((label, index) => (
          <span
            key={`${label}-${index}`}
            className="py-1 text-center text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted"
          >
            {label}
          </span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((date, index) => {
          if (!date) {
            return <span key={`blank-${index}`} aria-hidden="true" />;
          }

          const iso = toIsoDate(date);
          const { disabled, available, soldOut } = dayState(iso);
          const selected = iso === value;
          const isToday = iso === today;

          let stateLabel = '';
          if (availabilityByDate) {
            stateLabel = available
              ? ', available'
              : soldOut
                ? ', sold out'
                : ', unavailable';
          }

          const colorClass = disabled
            ? soldOut
              ? 'cursor-not-allowed text-[#c9c5bd] line-through'
              : 'cursor-not-allowed text-[#d2cec6]'
            : selected
              ? 'bg-ink font-semibold text-white hover:bg-ink'
              : available
                ? 'bg-[#edf6f0] font-semibold text-accent hover:bg-accent hover:text-white'
                : isToday
                  ? 'font-semibold text-accent hover:bg-[#f7f6f2]'
                  : 'text-ink-soft hover:bg-[#f7f6f2] hover:text-ink';

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelect(iso)}
              disabled={disabled}
              aria-pressed={selected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${date.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}${stateLabel}`}
              className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${colorClass}`}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>

      {availabilityByDate ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#f0ede7] pt-3 text-[0.6875rem] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full bg-accent"
              aria-hidden="true"
            />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full bg-[#d2cec6]"
              aria-hidden="true"
            />
            Unavailable
          </span>
          {hasSoldOut ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full border border-[#c9c5bd]"
                aria-hidden="true"
              />
              Sold out
            </span>
          ) : null}
        </div>
      ) : null}

      {showFooter ? (
        <div className="mt-3 flex items-center justify-between border-t border-[#f0ede7] pt-3">
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              disabled={!value}
              className="text-xs font-medium text-ink-muted transition hover:text-ink disabled:pointer-events-none disabled:opacity-40"
            >
              Clear
            </button>
          ) : (
            <span aria-hidden="true" />
          )}
          <button
            type="button"
            onClick={() => onSelect(today)}
            disabled={todayState.disabled}
            className="text-xs font-medium text-ink underline-offset-4 transition hover:underline disabled:pointer-events-none disabled:opacity-40"
          >
            Today
          </button>
        </div>
      ) : null}
    </div>
  );
}
