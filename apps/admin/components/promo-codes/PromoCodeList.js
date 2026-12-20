import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Money,
} from '../ui';
import {
  PROMO_DISCOUNT_TYPE_LABELS,
  formatPromoDiscount,
  formatPromoUsage,
  formatPromoValidity,
  promoCodeStatus,
  promoCodeStatusLabel,
  PROMO_CODE_STATUS_TONES,
} from '../../lib/promo-codes';

function PromoCodeStatus({ promo }) {
  const status = promoCodeStatus(promo);
  return (
    <Badge tone={PROMO_CODE_STATUS_TONES[status] || 'neutral'}>
      {promoCodeStatusLabel(status)}
    </Badge>
  );
}

const ACTION_LINK =
  'text-[13px] font-medium text-ink underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50';

export default function PromoCodeList({
  promoCodes = [],
  loading = false,
  error = '',
  filtered = false,
  busy = false,
  canManage = true,
  onRetry,
  onEdit,
  onDeactivate,
  onClearFilters,
}) {
  const columns = [
    {
      key: 'code',
      header: 'Code',
      cellClassName: 'align-top',
      render: (promo) => (
        <div className="min-w-[150px] max-w-[280px]">
          <p className="break-words font-mono text-sm font-semibold text-ink">
            {promo.code || '—'}
          </p>
          {promo.description ? (
            <p className="mt-1 line-clamp-2 text-[13px] leading-[18px] text-ink-muted">
              {promo.description}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'discount',
      header: 'Discount',
      cellClassName: 'align-top',
      render: (promo) => (
        <div className="min-w-[130px]">
          <p className="text-sm font-semibold text-ink">
            {formatPromoDiscount(promo) || '—'}
          </p>
          <p className="mt-1 text-[12px] leading-[18px] text-ink-muted">
            {PROMO_DISCOUNT_TYPE_LABELS[promo.discountType] || promo.discountType}{' '}
            · {promo.currency}
          </p>
          {promo.maxDiscountMinor !== null ? (
            <p className="mt-1 text-[12px] leading-[18px] text-ink-muted">
              Max{' '}
              <Money
                amount={promo.maxDiscountMinor}
                currency={promo.currency}
                minor
              />
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'validity',
      header: 'Validity',
      cellClassName: 'align-top',
      render: (promo) => (
        <p className="min-w-[170px] max-w-[260px] text-[13px] leading-[18px] text-ink-soft">
          {formatPromoValidity(promo)}
        </p>
      ),
    },
    {
      key: 'usage',
      header: 'Usage',
      cellClassName: 'align-top',
      render: (promo) => (
        <div className="min-w-[120px]">
          <p className="text-[13px] leading-[18px] text-ink-soft tabular-nums">
            {formatPromoUsage(promo)}
          </p>
          <p className="mt-1 text-[12px] leading-[18px] text-ink-muted">
            Per user:{' '}
            {promo.perUserLimit === null ? 'Unlimited' : promo.perUserLimit}
          </p>
        </div>
      ),
    },
    {
      key: 'rules',
      header: 'Rules',
      cellClassName: 'align-top',
      render: (promo) => (
        <ul className="min-w-[150px] space-y-1 text-[12px] leading-[18px] text-ink-muted">
          <li>
            {promo.minSpendMinor > 0 ? (
              <>
                Min spend{' '}
                <Money
                  amount={promo.minSpendMinor}
                  currency={promo.currency}
                  minor
                />
              </>
            ) : (
              'No minimum spend'
            )}
          </li>
          <li>
            {promo.appliesToTours.length
              ? `${promo.appliesToTours.length} ${
                  promo.appliesToTours.length === 1 ? 'tour' : 'tours'
                }`
              : 'All tours'}
          </li>
          {promo.firstBookingOnly ? (
            <li>First booking only</li>
          ) : null}
        </ul>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (promo) => <PromoCodeStatus promo={promo} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      cellClassName: 'align-top',
      render: (promo) =>
        canManage ? (
          <div className="flex min-w-[100px] flex-wrap gap-x-3 gap-y-1">
            <button
              type="button"
              className={ACTION_LINK}
              disabled={busy}
              onClick={() => onEdit?.(promo)}
            >
              Edit
            </button>
            {promo.active ? (
              <button
                type="button"
                className={`${ACTION_LINK} text-danger`}
                disabled={busy}
                onClick={() => onDeactivate?.(promo)}
              >
                Deactivate
              </button>
            ) : (
              <span className="text-[13px] text-ink-muted">Inactive</span>
            )}
          </div>
        ) : (
          <span className="text-[13px] text-ink-muted">View only</span>
        ),
    },
  ];

  return (
    <DataTable
      caption="Promotion codes"
      columns={columns}
      rows={promoCodes}
      loading={loading}
      loadingLabel="Loading promotion codes…"
      error={error}
      errorTitle="We could not load promotion codes."
      onRetry={onRetry}
      empty={
        <EmptyState
          variant="inline"
          title={
            filtered
              ? 'No promotion codes match these filters.'
              : 'No promotion codes yet.'
          }
          description={
            filtered
              ? 'Try another code, status or currency.'
              : 'Create the first promotion code to start offering discounts.'
          }
          action={
            filtered && onClearFilters ? (
              <Button variant="secondary" size="sm" onClick={onClearFilters}>
                Clear filters
              </Button>
            ) : null
          }
        />
      }
      minWidthClass="min-w-[1100px]"
    />
  );
}
