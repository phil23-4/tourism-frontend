import { useState } from 'react';
import {
  Popover,
  PopoverButton,
  PopoverPanel,
} from '@headlessui/react';
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import {
  addMonths,
  formatDisplayDate,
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

function Calendar({ value, min, onSelect, onClear }) {
  const today = currentIsoDate();
  const selectedDate = parseIsoDate(value);
  const fallbackDate = selectedDate || parseIsoDate(today) || new Date();
  const [view, setView] = useState({
    year: fallbackDate.getFullYear(),
    month: fallbackDate.getMonth(),
  });
  const minDate = parseIsoDate(min);
  const minIso = minDate ? min : null;
  const canGoPrev =
    !minDate ||
    view.year > minDate.getFullYear() ||
    (view.year === minDate.getFullYear() && view.month > minDate.getMonth());
  const canSelectToday = !minIso || today >= minIso;
  const cells = getMonthCells(view.year, view.month);

  return (
    <div>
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
          aria-label="Next month"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition hover:bg-[#f7f6f2] hover:text-ink"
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
          const disabled = Boolean(minIso && iso < minIso);
          const selected = iso === value;
          const isToday = iso === today;

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelect(iso)}
              disabled={disabled}
              aria-pressed={selected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={date.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
              className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                disabled
                  ? 'cursor-not-allowed text-[#c9c5bd]'
                  : selected
                    ? 'bg-ink font-semibold text-white hover:bg-ink'
                    : isToday
                      ? 'font-semibold text-accent hover:bg-[#f7f6f2]'
                      : 'text-ink-soft hover:bg-[#f7f6f2] hover:text-ink'
              }`}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[#f0ede7] pt-3">
        <button
          type="button"
          onClick={onClear}
          disabled={!value}
          className="text-xs font-medium text-ink-muted transition hover:text-ink disabled:pointer-events-none disabled:opacity-40"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={() => onSelect(today)}
          disabled={!canSelectToday}
          className="text-xs font-medium text-ink underline-offset-4 transition hover:underline disabled:pointer-events-none disabled:opacity-40"
        >
          Today
        </button>
      </div>
    </div>
  );
}

export default function DatePicker({
  id,
  value,
  onChange,
  min,
  placeholder = 'Select a date',
  ariaLabel,
  className = '',
}) {
  const displayValue = formatDisplayDate(value);
  const buttonLabel = ariaLabel
    ? `${ariaLabel}: ${displayValue || 'not selected'}`
    : undefined;

  return (
    <Popover className="relative">
      <PopoverButton
        id={id}
        type="button"
        aria-label={buttonLabel}
        className={`field flex w-full items-center justify-between gap-3 text-left ${className}`}
      >
        <span
          className={`truncate ${
            displayValue ? 'text-ink' : 'text-[#9b968c]'
          }`}
        >
          {displayValue || placeholder}
        </span>
        <CalendarDaysIcon
          className="h-5 w-5 shrink-0 text-ink-muted"
          aria-hidden="true"
        />
      </PopoverButton>

      <PopoverPanel
        anchor={{ to: 'bottom start', gap: 8, padding: 12 }}
        className="z-[120] w-[19rem] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-[#ebe8e1] bg-white p-4 shadow-soft focus:outline-none"
      >
        {({ close }) => (
          <Calendar
            value={value}
            min={min}
            onSelect={(next) => {
              onChange(next);
              close();
            }}
            onClear={() => {
              onChange('');
              close();
            }}
          />
        )}
      </PopoverPanel>
    </Popover>
  );
}
