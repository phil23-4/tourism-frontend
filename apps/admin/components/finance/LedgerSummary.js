import { Money } from '../ui';

function TotalItem({ label, amount, currency, emphasis = false }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd
        className={`mt-1.5 text-sm leading-[22px] ${
          emphasis ? 'font-semibold text-ink' : 'text-ink'
        }`}
      >
        <Money amount={amount} currency={currency} minor />
      </dd>
    </div>
  );
}

export default function LedgerSummary({ totals = [] }) {
  if (totals.length === 0) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {totals.map((total) => (
        <section key={total.currency} className="admin-panel p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-ink">
              {total.currency} movement
            </h2>
            <p className="text-[13px] text-ink-muted">Filtered totals</p>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <TotalItem
              label="Charges"
              amount={total.chargesMinor}
              currency={total.currency}
            />
            <TotalItem
              label="Refunds"
              amount={total.refundsMinor}
              currency={total.currency}
            />
            <TotalItem
              label="Payouts"
              amount={total.payoutsMinor}
              currency={total.currency}
            />
            <TotalItem
              label="Adjustments in"
              amount={total.adjustmentsInMinor}
              currency={total.currency}
            />
            <TotalItem
              label="Adjustments out"
              amount={total.adjustmentsOutMinor}
              currency={total.currency}
            />
            <TotalItem
              label="Provider fees"
              amount={total.providerFeesMinor}
              currency={total.currency}
            />
            <TotalItem
              label="Net"
              amount={total.netMinor}
              currency={total.currency}
              emphasis
            />
          </dl>
        </section>
      ))}
    </div>
  );
}
