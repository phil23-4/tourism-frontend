import { FormField } from '../ui';

export default function DateRangeFields({
  idPrefix,
  from = '',
  to = '',
  onChange,
}) {
  return (
    <div className="grid max-w-xl gap-4 sm:grid-cols-2">
      <FormField id={`${idPrefix}-from`} label="From" optional>
        {({ id }) => (
          <input
            id={id}
            type="date"
            value={from}
            onChange={(event) => onChange?.('from', event.target.value)}
            className="admin-field"
          />
        )}
      </FormField>
      <FormField id={`${idPrefix}-to`} label="To" optional>
        {({ id }) => (
          <input
            id={id}
            type="date"
            value={to}
            onChange={(event) => onChange?.('to', event.target.value)}
            className="admin-field"
          />
        )}
      </FormField>
    </div>
  );
}
