import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import GiftCardFilters from '../../../components/gift-cards/GiftCardFilters';
import GiftCardIssueForm from '../../../components/gift-cards/GiftCardIssueForm';
import GiftCardStatusBadge from '../../../components/gift-cards/GiftCardStatusBadge';
import {
  Button,
  DataTable,
  EmptyState,
  InlineMessage,
  Money,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  EMPTY_GIFT_CARD_FILTERS,
  GIFT_CARD_PAGE_SIZE,
  formatGiftCardDateTime,
  giftCardRecipientLabel,
  giftCardReferenceId,
} from '../../../lib/gift-cards';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function GiftCardsPage({ admin }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'giftcards.manage');
  const [filters, setFilters] = useState(EMPTY_GIFT_CARD_FILTERS);
  const [page, setPage] = useState(1);
  const [giftCards, setGiftCards] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [issued, setIssued] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(GIFT_CARD_PAGE_SIZE),
      });

      if (filters.status) params.set('status', filters.status);
      if (filters.currency) params.set('currency', filters.currency);
      if (filters.search) params.set('search', filters.search);

      try {
        const payload = await adminRequest(
          `/api/admin/gift-cards?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        const nextTotalPages = Math.max(
          0,
          Number(payload?.totalPages) || 0
        );
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setGiftCards(Array.isArray(payload?.giftCards) ? payload.giftCards : []);
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load gift cards. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, reloadKey, router]);

  const refreshList = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const applyFilters = useCallback((next) => {
    setPage(1);
    setFilters(next);
  }, []);

  const handleUnauthorized = useCallback(
    () => router.replace('/signin'),
    [router]
  );

  const handleIssued = useCallback(
    (giftCard) => {
      const code =
        typeof giftCard?.code === 'string' && giftCard.code
          ? giftCard.code
          : 'gift card';
      setNotice(`Gift card ${code} was issued.`);
      setIssued(giftCard?.id ? giftCard : null);
      setPage(1);
      setReloadKey((key) => key + 1);
    },
    []
  );

  const hasFilters = Boolean(
    filters.status || filters.currency || filters.search
  );

  const columns = [
    {
      key: 'code',
      header: 'Code',
      cellClassName: 'align-top',
      render: (giftCard) => (
        <div className="min-w-[150px] max-w-[220px]">
          <Link
            href={`/finance/gift-cards/${encodeURIComponent(giftCard.id)}`}
            className="break-all font-mono text-[12px] font-medium leading-[18px] text-ink underline underline-offset-4"
          >
            {giftCard.code || giftCard.id}
          </Link>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (giftCard) => <GiftCardStatusBadge status={giftCard.status} />,
    },
    {
      key: 'balance',
      header: 'Balance / initial',
      align: 'right',
      cellClassName: 'align-top',
      render: (giftCard) => (
        <div className="whitespace-nowrap">
          <Money
            amount={giftCard.balanceMinor}
            currency={giftCard.currency || 'USD'}
            minor
            className="block text-[13px] font-semibold text-ink"
          />
          <span className="mt-0.5 block text-[12px] text-ink-muted">
            of{' '}
            <Money
              amount={giftCard.initialAmountMinor}
              currency={giftCard.currency || 'USD'}
              minor
            />
          </span>
        </div>
      ),
    },
    {
      key: 'currency',
      header: 'Currency',
      cellClassName: 'align-top',
      render: (giftCard) => giftCard.currency || '—',
    },
    {
      key: 'recipient',
      header: 'Recipient',
      cellClassName: 'align-top',
      render: (giftCard) => {
        const email =
          giftCard.recipientName && giftCard.recipientEmail
            ? giftCard.recipientEmail
            : '';
        return (
          <div className="min-w-[150px] max-w-[260px]">
            <p className="break-words text-[13px] leading-[18px] text-ink">
              {giftCardRecipientLabel(giftCard)}
            </p>
            {email ? (
              <p className="mt-0.5 break-all text-[12px] leading-[16px] text-ink-muted">
                {email}
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'expiresAt',
      header: 'Expires',
      cellClassName: 'align-top',
      render: (giftCard) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatGiftCardDateTime(giftCard.expiresAt)}
        </span>
      ),
    },
    {
      key: 'sourceOrder',
      header: 'Source order',
      cellClassName: 'align-top',
      render: (giftCard) => {
        const sourceOrder = giftCardReferenceId(giftCard.sourceOrder);
        if (!sourceOrder) return <span className="text-ink-muted">—</span>;
        return (
          <span className="block max-w-[160px] break-all font-mono text-[12px] leading-[18px] text-ink-muted">
            {sourceOrder}
          </span>
        );
      },
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Gift cards"
      description="Issue, search and manage gift cards, balances, source orders and transaction history."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={refreshList}
        >
          Refresh
        </Button>
      }
    >
      <div className="space-y-6">
        {notice ? (
          <InlineMessage tone="success">
            {notice}
            {issued?.id ? (
              <>
                {' '}
                <Link
                  href={`/finance/gift-cards/${encodeURIComponent(
                    issued.id
                  )}`}
                  className="font-medium text-ink underline underline-offset-4"
                >
                  Open {issued.code || 'gift card'}
                </Link>
                .
              </>
            ) : null}
          </InlineMessage>
        ) : null}

        {canManage ? (
          <GiftCardIssueForm
            onIssued={handleIssued}
            onUnauthorized={handleUnauthorized}
          />
        ) : (
          <InlineMessage tone="info">
            You can view gift cards but need giftcards.manage to issue, edit or
            void one.
          </InlineMessage>
        )}

        <GiftCardFilters
          value={filters}
          onApply={applyFilters}
          loading={status === 'loading'}
        />

        <section aria-label="Gift cards">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Gift card records</h2>
            {status === 'ready' ? (
              <p className="text-[13px] text-ink-muted">
                <span className="tabular-nums">{totalResults}</span>{' '}
                {totalResults === 1 ? 'gift card' : 'gift cards'}
                {hasFilters ? ' match these filters' : ''}
              </p>
            ) : null}
          </div>

          <DataTable
            caption="Gift cards"
            columns={columns}
            rows={status === 'ready' ? giftCards : []}
            rowKey={(giftCard, index) => giftCard?.id || `gift-card-${index}`}
            loading={status === 'loading'}
            loadingLabel="Loading gift cards…"
            error={status === 'error' ? error : ''}
            errorTitle="We could not load gift cards."
            onRetry={refreshList}
            empty={
              <EmptyState
                variant="inline"
                title={
                  hasFilters
                    ? 'No gift cards match these filters.'
                    : 'No gift cards have been issued yet.'
                }
                description={
                  hasFilters
                    ? 'Try a different search, status or currency.'
                    : canManage
                      ? 'Use the form above to issue the first gift card.'
                      : 'An administrator with giftcards.manage can issue gift cards.'
                }
                action={
                  hasFilters ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => applyFilters(EMPTY_GIFT_CARD_FILTERS)}
                    >
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            }
            minWidthClass="min-w-[1080px]"
          />

          {totalPages > 1 ? (
            <Pagination
              className="mt-4"
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          ) : null}
        </section>
      </div>
    </AdminShell>
  );
}
