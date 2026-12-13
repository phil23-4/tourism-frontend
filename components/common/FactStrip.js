export default function FactStrip({ items = [] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-y border-[#ebe8e1] py-8 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.13em] text-ink-muted">
            {item.label}
          </dt>
          <dd className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-ink">
            {item.value}
          </dd>
          {item.note ? (
            <p className="mt-1 text-xs leading-5 text-ink-muted">{item.note}</p>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
