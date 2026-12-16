import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import { formatDisplayDate } from '../../lib/calendar';
import Calendar from './Calendar';

export default function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  availability,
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
            max={max}
            availability={availability}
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
