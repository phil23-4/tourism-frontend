import { FormField } from '../ui';
import {
  humanizeKey,
  schemaHasFields,
  schemaType,
} from '../../lib/bulk-operations';

function fieldId(pathPrefix, key) {
  return `bulk-operation-${`${pathPrefix}.${key}`.replace(
    /[^a-zA-Z0-9_-]/g,
    '-'
  )}`;
}

function ArrayField({ id, schema, value, onChange, disabled, describedBy, invalid }) {
  const items = Array.isArray(value) ? value : [];
  const itemSchema = Array.isArray(schema.items) ? schema.items[0] : schema.items;
  const itemType = schemaType(itemSchema);

  if (['object', 'array', 'anyOf'].includes(itemType)) {
    return (
      <p
        id={id}
        className="rounded-xl border border-line-soft bg-surface-raised px-4 py-3 text-[13px] leading-[18px] text-ink-muted"
      >
        This list uses a structured item schema. Use the API or a future custom
        form for it.
      </p>
    );
  }

  return (
    <textarea
      id={id}
      rows={3}
      value={items.join('\n')}
      onChange={(event) => {
        const next = event.target.value
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);
        onChange(next);
      }}
      disabled={disabled}
      className="admin-field h-auto min-h-[104px] resize-y py-3 font-mono text-[12px]"
      placeholder="One value per line"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    />
  );
}

function ScalarField({ id, schema, value, onChange, disabled, describedBy, invalid }) {
  const type = schemaType(schema);
  const options = Array.isArray(schema.enum) ? schema.enum : null;

  if (options) {
    return (
      <select
        id={id}
        value={value === undefined || value === null ? '' : String(value)}
        onChange={(event) => {
          const next = event.target.value;
          if (next === '') onChange('');
          else if (type === 'integer' || type === 'number') onChange(Number(next));
          else onChange(next);
        }}
        disabled={disabled}
        className="admin-field"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      >
        <option value="">Choose one</option>
        {options.map((option) => (
          <option key={String(option)} value={String(option)}>
            {String(option)}
          </option>
        ))}
      </select>
    );
  }

  if (type === 'integer' || type === 'number') {
    return (
      <input
        id={id}
        type="number"
        step={type === 'integer' ? '1' : 'any'}
        value={value === undefined || value === null ? '' : value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="admin-field"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
    );
  }

  if (type === 'array') {
    return (
      <ArrayField
        id={id}
        schema={schema}
        value={value}
        onChange={onChange}
        disabled={disabled}
        describedBy={describedBy}
        invalid={invalid}
      />
    );
  }

  if (type === 'object' || type === 'anyOf') {
    return (
      <p
        id={id}
        className="rounded-xl border border-line-soft bg-surface-raised px-4 py-3 text-[13px] leading-[18px] text-ink-muted"
      >
        This field uses a structured schema. Use the API for this action.
      </p>
    );
  }

  return (
    <input
      id={id}
      type="text"
      value={value === undefined || value === null ? '' : value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className="admin-field"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    />
  );
}

function OneField({
  name,
  schema,
  value,
  onChange,
  errors,
  pathPrefix,
  disabled,
}) {
  const type = schemaType(schema);
  const path = `${pathPrefix}.${name}`;
  const id = fieldId(pathPrefix, name);
  const error = errors?.[path];
  const label = humanizeKey(name);
  const hint = schema?.description || undefined;

  if (type === 'object') {
    if (!schemaHasFields(schema)) return null;

    return (
      <fieldset
        className="rounded-2xl border border-line-soft bg-surface-raised p-4 sm:p-5"
        aria-describedby={hint ? `${id}-description` : undefined}
      >
        <legend className="px-1 admin-label">{label}</legend>
        {hint ? (
          <p
            id={`${id}-description`}
            className="mt-1 text-[13px] leading-[18px] text-ink-muted"
          >
            {hint}
          </p>
        ) : null}
        <div className="mt-3 space-y-4">
          <BulkOperationSchemaFields
            schema={schema}
            value={value}
            onChange={onChange}
            errors={errors}
            pathPrefix={path}
            disabled={disabled}
          />
        </div>
        {error ? (
          <p className="mt-2 text-[13px] leading-[18px] text-danger">
            {error}
          </p>
        ) : null}
      </fieldset>
    );
  }

  if (type === 'boolean') {
    return (
      <div>
        <label
          htmlFor={id}
          className="flex items-center gap-2 text-[13px] font-medium leading-[18px] text-ink"
        >
          <input
            id={id}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => onChange(event.target.checked)}
            disabled={disabled}
            className="h-4 w-4 rounded border-line-control accent-ink"
            aria-invalid={error ? true : undefined}
            aria-describedby={hint ? `${id}-hint` : undefined}
          />
          <span>{label}</span>
        </label>
        {hint ? (
          <p
            id={`${id}-hint`}
            className="mt-2 text-[13px] leading-[18px] text-ink-muted"
          >
            {hint}
          </p>
        ) : null}
        {error ? (
          <p className="mt-2 text-[13px] leading-[18px] text-danger">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <FormField
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={Boolean(schema?.__required)}
    >
      {({ describedBy, invalid }) => (
        <ScalarField
          id={id}
          schema={schema}
          value={value}
          onChange={onChange}
          disabled={disabled}
          describedBy={describedBy}
          invalid={invalid}
        />
      )}
    </FormField>
  );
}

export default function BulkOperationSchemaFields({
  schema,
  value,
  onChange,
  errors = {},
  pathPrefix = 'selection',
  disabled = false,
}) {
  if (!schemaHasFields(schema)) return null;

  const source = value && typeof value === 'object' ? value : {};
  const required = new Set(schema.required || []);
  const properties = Object.entries(schema.properties || {});

  return (
    <>
      {properties.map(([name, childSchema]) => (
        <OneField
          key={name}
          name={name}
          schema={{
            ...childSchema,
            __required: required.has(name),
          }}
          value={source[name]}
          onChange={(next) =>
            onChange({
              ...source,
              [name]: next,
            })
          }
          errors={errors}
          pathPrefix={pathPrefix}
          disabled={disabled}
        />
      ))}
    </>
  );
}
