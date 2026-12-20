import { Component } from 'react';
import Link from 'next/link';
import { EmptyState, InlineMessage, Money } from '../ui';
import {
  CANCELLATION_LABELS,
  CONVERSION_COUNT_LABELS,
  CONVERSION_RATE_LABELS,
  GRANULARITY_LABELS,
  LEDGER_CASH_LABELS,
  LEDGER_GIFT_CARD_LABELS,
  LEDGER_PROMOTION_LABELS,
  REFUND_LABELS,
  RELATIVE_RANGE_LABELS,
  REVENUE_METRIC_LABELS,
  formatRatePercent,
  formatReportDate,
  formatReportDateTime,
  formatReportNumber,
  isAdminObjectId,
} from '../../lib/reports';

const HEADER_BASE =
  'border-b border-line-soft px-4 py-3 text-[11px] font-semibold uppercase leading-[16px] tracking-[0.06em] text-ink-muted';
const CELL_BASE = 'px-4 py-3 align-top';

function alignClass(align) {
  if (align === 'right') return 'text-right tabular-nums';
  if (align === 'center') return 'text-center';
  return 'text-left';
}

function periodLabel(value, granularity) {
  if (!value) return '—';

  if (granularity === 'month') {
    const date = new Date(value);

    if (!Number.isNaN(date.getTime())) {
      try {
        return new Intl.DateTimeFormat('en-US', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }).format(date);
      } catch (error) {
        // Fall through to the generic date label below.
      }
    }
  }

  const label = formatReportDate(value);

  if (!label) return '—';
  if (granularity === 'week') return `Week of ${label}`;
  return label;
}

function safeJson(value) {
  try {
    return JSON.stringify(value, null, 2);
  } catch (error) {
    return '"The report data could not be serialized."';
  }
}

function UnknownReportData({ report, message }) {
  const payload =
    report && typeof report === 'object' && 'data' in report
      ? report.data
      : report;

  return (
    <div>
      <InlineMessage tone="warning" className="mb-3">
        {message ||
          'This report returned data in an unexpected shape. The raw payload is shown below.'}
      </InlineMessage>
      <pre className="max-h-[520px] overflow-auto rounded-2xl border border-line-soft bg-paper-warm p-4 text-[12px] leading-[18px] text-ink">
        {safeJson(payload)}
      </pre>
    </div>
  );
}

function MoneyStat({ label, amountMinor, currency, emphasis = false }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase leading-[14px] tracking-[0.06em] text-ink-muted">
        {label}
      </dt>
      <dd
        className={`mt-1 text-sm leading-[22px] ${
          emphasis ? 'font-semibold text-ink' : 'text-ink'
        }`}
      >
        <Money amount={amountMinor} currency={currency} minor />
      </dd>
    </div>
  );
}

function CountStat({ label, value, emphasis = false }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase leading-[14px] tracking-[0.06em] text-ink-muted">
        {label}
      </dt>
      <dd
        className={`mt-1 text-sm leading-[22px] tabular-nums ${
          emphasis ? 'font-semibold text-ink' : 'text-ink'
        }`}
      >
        {formatReportNumber(value)}
      </dd>
    </div>
  );
}

function NameLink({ href, children }) {
  if (!href) {
    return <span className="font-medium text-ink">{children}</span>;
  }

  return (
    <Link
      href={href}
      className="font-medium text-ink underline underline-offset-4 hover:text-ink-soft"
    >
      {children}
    </Link>
  );
}

function ReportTable({
  caption,
  columns,
  rows,
  rowKey,
  emptyTitle,
  emptyDescription,
  footer,
  minWidthClass = 'min-w-[720px]',
}) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return (
      <EmptyState
        variant="inline"
        title={emptyTitle || 'No results for this range.'}
        description={emptyDescription}
      />
    );
  }

  const keyFor = (row, index) => {
    if (typeof rowKey === 'function') return rowKey(row, index);
    if (rowKey) return row?.[rowKey] ?? index;
    return index;
  };

  const cell = (column, row, index, isFooter) =>
    column.render ? column.render(row, index, isFooter) : row?.[column.key];

  return (
    <div className="overflow-x-auto rounded-2xl border border-line-soft">
      <table className={`w-full border-collapse text-sm ${minWidthClass}`}>
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-paper-warm">
          <tr>
            {columns.map((column, index) => (
              <th
                key={column.key || index}
                scope="col"
                className={`${HEADER_BASE} ${alignClass(column.align)}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={keyFor(row, index)}
              className="border-t border-line-soft align-top"
            >
              {columns.map((column, columnIndex) => (
                <td
                  key={column.key || columnIndex}
                  className={`${CELL_BASE} text-ink-soft ${alignClass(
                    column.align
                  )}`}
                >
                  {cell(column, row, index, false) ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {Array.isArray(footer) && footer.length ? (
          <tfoot className="bg-paper-warm font-semibold">
            {footer.map((row, index) => (
              <tr
                key={`report-total-${index}`}
                className="border-t border-line-strong"
              >
                {columns.map((column, columnIndex) => (
                  <td
                    key={column.key || columnIndex}
                    className={`${CELL_BASE} text-ink ${alignClass(
                      column.align
                    )}`}
                  >
                    {cell(column, row, index, true) ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}

function PeriodCell({ value, granularity }) {
  return (
    <time dateTime={value || undefined} className="whitespace-nowrap">
      {periodLabel(value, granularity)}
    </time>
  );
}

/* ----------------------------- analytics.revenue ------------------------- */

function RevenueReport({ data }) {
  const currencies = Array.isArray(data?.currencies) ? data.currencies : null;

  if (!currencies) return <UnknownReportData report={data} />;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Revenue over time</h3>
        <p className="mt-1 max-w-3xl text-[13px] leading-[20px] text-ink-muted">
          Operating cash movements by currency and period. Revenue is gross
          charges plus adjustments in, less refunds and adjustments out; net
          cash also subtracts payouts.
        </p>
      </div>

      {currencies.length === 0 ? (
        <EmptyState
          variant="inline"
          title="No revenue in this range."
          description="Try a wider date range or a different currency."
        />
      ) : null}

      {currencies.map((entry, entryIndex) => {
        const currency = entry?.currency || '';
        const points = Array.isArray(entry?.points) ? entry.points : [];
        const columns = [
          {
            key: 'period',
            header: 'Period',
            render: (row, index, isFooter) =>
              isFooter ? (
                'Total'
              ) : (
                <PeriodCell value={row?.period} granularity={data.granularity} />
              ),
          },
          ...Object.entries(REVENUE_METRIC_LABELS).map(([key, label]) => ({
            key,
            header: label,
            align: 'right',
            render: (row) => (
              <Money amount={row?.[key]} currency={currency} minor />
            ),
          })),
        ];

        return (
          <section
            key={currency || `currency-${entryIndex}`}
            aria-label={`${currency || 'All currencies'} revenue`}
            className="space-y-3"
          >
            <h4 className="text-base font-semibold">
              {currency || 'Unknown currency'}
            </h4>
            <dl className="grid grid-cols-2 gap-4 rounded-2xl border border-line-soft bg-paper-warm p-4 sm:grid-cols-4 xl:grid-cols-7">
              {Object.entries(REVENUE_METRIC_LABELS).map(([key, label]) => (
                <MoneyStat
                  key={key}
                  label={label}
                  amountMinor={entry?.totals?.[key]}
                  currency={currency}
                  emphasis={key === 'netCashMinor'}
                />
              ))}
            </dl>
            <ReportTable
              caption={`${currency || 'Currency'} revenue by ${
                data.granularity || 'period'
              }`}
              columns={columns}
              rows={points}
              rowKey={(row, index) => `${currency}-${row?.period || 'period'}-${index}`}
              footer={entry?.totals ? [entry.totals] : null}
              emptyTitle="No revenue points in this range."
              emptyDescription="The server returned no period rows for this currency."
              minWidthClass="min-w-[1080px]"
            />
          </section>
        );
      })}
    </div>
  );
}

/* ------------------------------ ledger.summary --------------------------- */

function LedgerSummaryReport({ data }) {
  const currencies = Array.isArray(data?.currencies) ? data.currencies : null;

  if (!currencies) return <UnknownReportData report={data} />;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Ledger movement summary</h3>
        <p className="mt-1 max-w-3xl text-[13px] leading-[20px] text-ink-muted">
          Operating cash, promotional discounts and gift-card liability
          movements by currency and period. Promotional discounts are a
          non-cash memo; gift-card redemptions are a tender movement, not new
          cash or revenue.
        </p>
      </div>

      {currencies.length === 0 ? (
        <EmptyState
          variant="inline"
          title="No ledger movement in this range."
          description="Try a wider date range or a different currency."
        />
      ) : null}

      {currencies.map((entry, entryIndex) => {
        const currency = entry?.currency || '';
        const points = Array.isArray(entry?.points) ? entry.points : [];
        const totals = entry?.totals || {};
        const columns = [
          {
            key: 'period',
            header: 'Period',
            render: (row, index, isFooter) =>
              isFooter ? (
                'Total'
              ) : (
                <PeriodCell value={row?.period} granularity={data.granularity} />
              ),
          },
          ...Object.entries(LEDGER_CASH_LABELS).map(([key, label]) => ({
            key: `cash.${key}`,
            header: label,
            align: 'right',
            render: (row) => (
              <Money amount={row?.cash?.[key]} currency={currency} minor />
            ),
          })),
          {
            key: 'promotions.discountMinor',
            header: LEDGER_PROMOTION_LABELS.discountMinor,
            align: 'right',
            render: (row) => (
              <Money
                amount={row?.promotions?.discountMinor}
                currency={currency}
                minor
              />
            ),
          },
          {
            key: 'promotions.count',
            header: `${LEDGER_PROMOTION_LABELS.count} (count)`,
            align: 'right',
            render: (row) => formatReportNumber(row?.promotions?.count),
          },
          ...Object.entries(LEDGER_GIFT_CARD_LABELS).map(([key, label]) => ({
            key: `giftCards.${key}`,
            header: `Gift cards · ${label}`,
            align: 'right',
            render: (row) => (
              <Money amount={row?.giftCards?.[key]} currency={currency} minor />
            ),
          })),
        ];

        return (
          <section
            key={currency || `currency-${entryIndex}`}
            aria-label={`${currency || 'All currencies'} ledger movement`}
            className="space-y-4"
          >
            <h4 className="text-base font-semibold">
              {currency || 'Unknown currency'}
            </h4>

            <div className="grid gap-4 xl:grid-cols-3">
              <div className="admin-panel p-4">
                <h5 className="admin-eyebrow">Cash movements</h5>
                <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {Object.entries(LEDGER_CASH_LABELS).map(([key, label]) => (
                    <MoneyStat
                      key={key}
                      label={label}
                      amountMinor={totals?.cash?.[key]}
                      currency={currency}
                      emphasis={key === 'netOperatingCashMinor'}
                    />
                  ))}
                </dl>
              </div>

              <div className="admin-panel p-4">
                <h5 className="admin-eyebrow">Promotional discounts</h5>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <MoneyStat
                    label={LEDGER_PROMOTION_LABELS.discountMinor}
                    amountMinor={totals?.promotions?.discountMinor}
                    currency={currency}
                  />
                  <CountStat
                    label={LEDGER_PROMOTION_LABELS.count}
                    value={totals?.promotions?.count}
                  />
                </dl>
                <p className="mt-3 text-[12px] leading-[18px] text-ink-muted">
                  Promotional discounts are a non-cash memo and do not change
                  operating cash.
                </p>
              </div>

              <div className="admin-panel p-4">
                <h5 className="admin-eyebrow">Gift cards</h5>
                <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {Object.entries(LEDGER_GIFT_CARD_LABELS).map(
                    ([key, label]) => (
                      <MoneyStat
                        key={key}
                        label={label}
                        amountMinor={totals?.giftCards?.[key]}
                        currency={currency}
                        emphasis={key === 'netLiabilityMovementMinor'}
                      />
                    )
                  )}
                </dl>
              </div>
            </div>

            <div>
              <h5 className="mb-2 text-sm font-semibold">By period</h5>
              <ReportTable
                caption={`${currency || 'Currency'} ledger movement by ${
                  data.granularity || 'period'
                }`}
                columns={columns}
                rows={points}
                rowKey={(row, index) => `${currency}-${row?.period || 'period'}-${index}`}
                footer={entry?.totals ? [entry.totals] : null}
                emptyTitle="No period rows in this range."
                emptyDescription="The server returned no ledger movement for this currency."
                minWidthClass="min-w-[1680px]"
              />
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ----------------------------- analytics.top-tours ----------------------- */

function TourName({ tour }) {
  const id = tour?.id;
  const name = typeof tour?.name === 'string' ? tour.name : '';
  const href =
    id && isAdminObjectId(id)
      ? `/content/tours/${encodeURIComponent(id)}`
      : null;
  const slug = typeof tour?.slug === 'string' ? tour.slug : '';

  return (
    <div className="min-w-[160px]">
      <NameLink href={href}>{name || 'Unnamed tour'}</NameLink>
      {slug ? (
        <span className="mt-0.5 block font-mono text-[12px] text-ink-muted">
          {slug}
        </span>
      ) : null}
    </div>
  );
}

function DestinationName({ destination }) {
  const id = destination?.id;
  const name = typeof destination?.name === 'string' ? destination.name : '';
  const href =
    id && isAdminObjectId(id)
      ? `/content/destinations/${encodeURIComponent(id)}`
      : null;
  const slug = typeof destination?.slug === 'string' ? destination.slug : '';

  return (
    <div className="min-w-[160px]">
      <NameLink href={href}>{name || 'Unnamed destination'}</NameLink>
      {slug ? (
        <span className="mt-0.5 block font-mono text-[12px] text-ink-muted">
          {slug}
        </span>
      ) : null}
    </div>
  );
}

function TopToursReport({ data }) {
  const results = Array.isArray(data?.results) ? data.results : null;

  if (!results) return <UnknownReportData report={data} />;

  const columns = [
    {
      key: 'tour',
      header: 'Tour',
      render: (row) => <TourName tour={row?.tour} />,
    },
    {
      key: 'destination',
      header: 'Destination',
      render: (row) => <DestinationName destination={row?.destination} />,
    },
    {
      key: 'currency',
      header: 'Currency',
      render: (row) => row?.currency || '—',
    },
    {
      key: 'revenueMinor',
      header: 'Revenue',
      align: 'right',
      render: (row) => (
        <Money amount={row?.revenueMinor} currency={row?.currency} minor />
      ),
    },
    {
      key: 'paymentCount',
      header: 'Payments',
      align: 'right',
      render: (row) => formatReportNumber(row?.paymentCount),
    },
    {
      key: 'bookingCount',
      header: 'Bookings',
      align: 'right',
      render: (row) => formatReportNumber(row?.bookingCount),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold">Top tours</h3>
        <p className="mt-1 max-w-3xl text-[13px] leading-[20px] text-ink-muted">
          Tours ranked by net collected revenue in the selected range and
          currency.
        </p>
      </div>
      <ReportTable
        caption="Top tours ranked by net collected revenue"
        columns={columns}
        rows={results}
        rowKey={(row, index) =>
          `${row?.tour?.id || 'tour'}-${row?.currency || ''}-${index}`
        }
        emptyTitle="No tour revenue in this range."
        emptyDescription="Try a wider date range or a different currency."
        minWidthClass="min-w-[860px]"
      />
    </div>
  );
}

/* -------------------------- analytics.top-destinations ------------------- */

function TopDestinationsReport({ data }) {
  const results = Array.isArray(data?.results) ? data.results : null;

  if (!results) return <UnknownReportData report={data} />;

  const columns = [
    {
      key: 'destination',
      header: 'Destination',
      render: (row) => <DestinationName destination={row?.destination} />,
    },
    {
      key: 'currency',
      header: 'Currency',
      render: (row) => row?.currency || '—',
    },
    {
      key: 'revenueMinor',
      header: 'Revenue',
      align: 'right',
      render: (row) => (
        <Money amount={row?.revenueMinor} currency={row?.currency} minor />
      ),
    },
    {
      key: 'paymentCount',
      header: 'Payments',
      align: 'right',
      render: (row) => formatReportNumber(row?.paymentCount),
    },
    {
      key: 'bookingCount',
      header: 'Bookings',
      align: 'right',
      render: (row) => formatReportNumber(row?.bookingCount),
    },
    {
      key: 'tourCount',
      header: 'Tours',
      align: 'right',
      render: (row) => formatReportNumber(row?.tourCount),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold">Top destinations</h3>
        <p className="mt-1 max-w-3xl text-[13px] leading-[20px] text-ink-muted">
          Destinations ranked by net collected revenue in the selected range
          and currency.
        </p>
      </div>
      <ReportTable
        caption="Top destinations ranked by net collected revenue"
        columns={columns}
        rows={results}
        rowKey={(row, index) =>
          `${row?.destination?.id || 'destination'}-${row?.currency || ''}-${index}`
        }
        emptyTitle="No destination revenue in this range."
        emptyDescription="Try a wider date range or a different currency."
        minWidthClass="min-w-[860px]"
      />
    </div>
  );
}

/* ----------------------------- analytics.conversion ---------------------- */

function ConversionReport({ data }) {
  const counts = data?.counts;
  const rates = data?.rates;

  if (
    !counts ||
    typeof counts !== 'object' ||
    !rates ||
    typeof rates !== 'object'
  ) {
    return <UnknownReportData report={data} />;
  }

  const rateRows = Object.entries(CONVERSION_RATE_LABELS).map(
    ([key, label]) => ({
      key,
      label,
      value: rates[key],
    })
  );

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold">Booking conversion</h3>
        <p className="mt-1 max-w-3xl text-[13px] leading-[20px] text-ink-muted">
          Booking-stage counts for bookings created in the range, with the
          conversion rates the API calculated from them.
        </p>
      </div>

      <section aria-label="Booking stage counts" className="admin-panel p-4">
        <h4 className="text-base font-semibold">Booking stages</h4>
        <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {Object.entries(CONVERSION_COUNT_LABELS).map(([key, label]) => (
            <CountStat
              key={key}
              label={label}
              value={counts[key]}
              emphasis={key === 'created'}
            />
          ))}
        </dl>
      </section>

      <section aria-label="Conversion rates" className="space-y-3">
        <h4 className="text-base font-semibold">Conversion rates</h4>
        <ReportTable
          caption="Booking conversion rates"
          columns={[
            {
              key: 'label',
              header: 'Rate',
              render: (row) => row?.label,
            },
            {
              key: 'value',
              header: 'Value',
              align: 'right',
              render: (row) => (
                <span className="tabular-nums">
                  {formatRatePercent(row?.value)}
                </span>
              ),
            },
          ]}
          rows={rateRows}
          rowKey="key"
          emptyTitle="No conversion rates returned."
          emptyDescription="The server returned no conversion rate values."
          minWidthClass="min-w-[420px]"
        />
      </section>
    </div>
  );
}

/* ---------------------------- analytics.cancellations -------------------- */

function CancellationsReport({ data }) {
  const cancellations = Array.isArray(data?.cancellations)
    ? data.cancellations
    : null;
  const refunds = Array.isArray(data?.refunds) ? data.refunds : null;

  if (!cancellations || !refunds) {
    return <UnknownReportData report={data} />;
  }

  const cancellationColumns = [
    {
      key: 'currency',
      header: 'Currency',
      render: (row) => row?.currency || '—',
    },
    {
      key: 'totalBookings',
      header: CANCELLATION_LABELS.totalBookings,
      align: 'right',
      render: (row) => formatReportNumber(row?.totalBookings),
    },
    {
      key: 'cancelledBookings',
      header: CANCELLATION_LABELS.cancelledBookings,
      align: 'right',
      render: (row) => formatReportNumber(row?.cancelledBookings),
    },
    {
      key: 'completedBookings',
      header: CANCELLATION_LABELS.completedBookings,
      align: 'right',
      render: (row) => formatReportNumber(row?.completedBookings),
    },
    {
      key: 'noShowBookings',
      header: CANCELLATION_LABELS.noShowBookings,
      align: 'right',
      render: (row) => formatReportNumber(row?.noShowBookings),
    },
    {
      key: 'cancellationRate',
      header: CANCELLATION_LABELS.cancellationRate,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums">
          {formatRatePercent(row?.cancellationRate)}
        </span>
      ),
    },
  ];

  const refundColumns = [
    {
      key: 'currency',
      header: 'Currency',
      render: (row) => row?.currency || '—',
    },
    {
      key: 'count',
      header: REFUND_LABELS.count,
      align: 'right',
      render: (row) => formatReportNumber(row?.count),
    },
    {
      key: 'amountMinor',
      header: REFUND_LABELS.amountMinor,
      align: 'right',
      render: (row) => (
        <Money amount={row?.amountMinor} currency={row?.currency} minor />
      ),
    },
    {
      key: 'grossChargesMinor',
      header: REFUND_LABELS.grossChargesMinor,
      align: 'right',
      render: (row) => (
        <Money
          amount={row?.grossChargesMinor}
          currency={row?.currency}
          minor
        />
      ),
    },
    {
      key: 'refundRate',
      header: REFUND_LABELS.refundRate,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums">
          {formatRatePercent(row?.refundRate)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold">Cancellations and refunds</h3>
        <p className="mt-1 max-w-3xl text-[13px] leading-[20px] text-ink-muted">
          Cancellation rates cover bookings created in the range. Refund
          rates compare succeeded refunds processed in the range with gross
          charges for the same currency.
        </p>
      </div>

      <section aria-label="Cancellations by currency" className="space-y-3">
        <h4 className="text-base font-semibold">Cancellations by currency</h4>
        <ReportTable
          caption="Bookings and cancellations by currency"
          columns={cancellationColumns}
          rows={cancellations}
          rowKey={(row, index) => `${row?.currency || 'currency'}-${index}`}
          emptyTitle="No cancellation data in this range."
          emptyDescription="The server returned no booking rows for this currency filter."
          minWidthClass="min-w-[760px]"
        />
      </section>

      <section aria-label="Refunds by currency" className="space-y-3">
        <h4 className="text-base font-semibold">Refunds by currency</h4>
        <ReportTable
          caption="Refund counts, amounts and rates by currency"
          columns={refundColumns}
          rows={refunds}
          rowKey={(row, index) => `${row?.currency || 'currency'}-${index}`}
          emptyTitle="No refund data in this range."
          emptyDescription="The server returned no refund rows for this currency filter."
          minWidthClass="min-w-[760px]"
        />
      </section>
    </div>
  );
}

/* -------------------------- analytics.guide-earnings --------------------- */

function RecipientCell({ recipient }) {
  const username =
    typeof recipient?.username === 'string' ? recipient.username.trim() : '';
  const email = typeof recipient?.email === 'string' ? recipient.email.trim() : '';
  const canLink = Boolean(username) && isAdminObjectId(recipient?.id);
  const href = canLink
    ? `/people/${encodeURIComponent(recipient.id)}`
    : null;

  return (
    <div className="min-w-[180px]">
      <NameLink href={href}>{username || email || 'Unknown recipient'}</NameLink>
      {username && email ? (
        <span className="mt-0.5 block break-all text-[12px] text-ink-muted">
          {email}
        </span>
      ) : null}
    </div>
  );
}

function GuideEarningsReport({ data }) {
  const totals = Array.isArray(data?.totals) ? data.totals : null;
  const results = Array.isArray(data?.results) ? data.results : null;

  if (!totals || !results) return <UnknownReportData report={data} />;

  const totalColumns = [
    {
      key: 'currency',
      header: 'Currency',
      render: (row) => row?.currency || '—',
    },
    {
      key: 'paidEarningsMinor',
      header: 'Paid earnings',
      align: 'right',
      render: (row) => (
        <Money
          amount={row?.paidEarningsMinor}
          currency={row?.currency}
          minor
        />
      ),
    },
    {
      key: 'payoutCount',
      header: 'Payouts',
      align: 'right',
      render: (row) => formatReportNumber(row?.payoutCount),
    },
  ];

  const resultColumns = [
    {
      key: 'recipient',
      header: 'Recipient',
      render: (row) => <RecipientCell recipient={row?.recipient} />,
    },
    {
      key: 'currency',
      header: 'Currency',
      render: (row) => row?.currency || '—',
    },
    {
      key: 'paidEarningsMinor',
      header: 'Paid earnings',
      align: 'right',
      render: (row) => (
        <Money
          amount={row?.paidEarningsMinor}
          currency={row?.currency}
          minor
        />
      ),
    },
    {
      key: 'payoutCount',
      header: 'Payouts',
      align: 'right',
      render: (row) => formatReportNumber(row?.payoutCount),
    },
    {
      key: 'lastPaidAt',
      header: 'Last paid',
      render: (row) =>
        row?.lastPaidAt ? (
          <time dateTime={row.lastPaidAt} className="whitespace-nowrap">
            {formatReportDateTime(row.lastPaidAt) || '—'}
          </time>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold">Guide earnings</h3>
        <p className="mt-1 max-w-3xl text-[13px] leading-[20px] text-ink-muted">
          Paid operator earnings by recipient and currency for payouts
          processed in the range.
        </p>
      </div>

      <section aria-label="Paid earnings by currency" className="space-y-3">
        <h4 className="text-base font-semibold">Paid earnings by currency</h4>
        <ReportTable
          caption="Paid earnings and payout counts by currency"
          columns={totalColumns}
          rows={totals}
          rowKey={(row, index) => `${row?.currency || 'currency'}-${index}`}
          emptyTitle="No paid earnings in this range."
          emptyDescription="Try a wider date range or a different currency."
          minWidthClass="min-w-[520px]"
        />
      </section>

      <section aria-label="Recipient earnings" className="space-y-3">
        <h4 className="text-base font-semibold">Recipients</h4>
        <ReportTable
          caption="Paid earnings by recipient"
          columns={resultColumns}
          rows={results}
          rowKey={(row, index) =>
            `${row?.recipient?.id || 'recipient'}-${row?.currency || ''}-${index}`
          }
          emptyTitle="No recipients paid in this range."
          emptyDescription="Try a wider date range or a different currency."
          minWidthClass="min-w-[760px]"
        />
      </section>
    </div>
  );
}

/* ------------------------------ result boundary -------------------------- */

class ReportRenderBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previousProps) {
    if (previousProps.report !== this.props.report && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (this.state.failed) {
      return (
        <UnknownReportData
          report={this.props.report}
          message="This report data could not be displayed in tables. The raw JSON response is shown instead."
        />
      );
    }

    return this.props.children;
  }
}

function ReportBody({ report }) {
  if (
    !report ||
    typeof report !== 'object' ||
    !report.data ||
    typeof report.data !== 'object'
  ) {
    return (
      <InlineMessage tone="warning">
        The report returned no data to display.
      </InlineMessage>
    );
  }

  switch (report.key) {
    case 'ledger.summary':
      return <LedgerSummaryReport data={report.data} />;
    case 'analytics.revenue':
      return <RevenueReport data={report.data} />;
    case 'analytics.top-tours':
      return <TopToursReport data={report.data} />;
    case 'analytics.top-destinations':
      return <TopDestinationsReport data={report.data} />;
    case 'analytics.conversion':
      return <ConversionReport data={report.data} />;
    case 'analytics.cancellations':
      return <CancellationsReport data={report.data} />;
    case 'analytics.guide-earnings':
      return <GuideEarningsReport data={report.data} />;
    default:
      return <UnknownReportData report={report} />;
  }
}

export default function ReportResult({ report }) {
  return (
    <ReportRenderBoundary report={report}>
      <ReportBody report={report} />
    </ReportRenderBoundary>
  );
}

export function ResolvedReportParameters({ report }) {
  const parameters = report?.parameters;

  if (!parameters || typeof parameters !== 'object') return null;

  const rows = [];
  const add = (label, value, hint) => {
    if (value === undefined || value === null || value === '') return;
    rows.push({ label, value: String(value), hint: hint || '' });
  };

  add('From', parameters.from, formatReportDate(parameters.from));
  add('To', parameters.to, formatReportDate(parameters.to));
  add('Time zone', parameters.timezone);
  add(
    'Currency',
    parameters.currency || 'All currencies',
    parameters.currency ? '' : 'No currency filter'
  );
  add(
    'Granularity',
    parameters.granularity,
    GRANULARITY_LABELS[parameters.granularity] || ''
  );
  add('Limit', parameters.limit);
  add(
    'Relative range',
    parameters.relativeRange,
    RELATIVE_RANGE_LABELS[parameters.relativeRange] || ''
  );

  return (
    <div
      className="rounded-2xl border border-line-soft bg-paper-warm p-4 sm:p-5"
      aria-label="Server-resolved parameters"
    >
      <h3 className="admin-eyebrow">Server-resolved parameters</h3>
      <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase leading-[14px] tracking-[0.06em] text-ink-muted">
              {row.label}
            </dt>
            <dd className="mt-1 break-words font-mono text-[12px] leading-[18px] text-ink">
              {row.value}
              {row.hint ? (
                <span className="mt-0.5 block font-sans text-[12px] text-ink-muted">
                  {row.hint}
                </span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[12px] leading-[18px] text-ink-muted">
        These are the exact parameters the API used for this result, including
        its resolved dates.
      </p>
    </div>
  );
}
