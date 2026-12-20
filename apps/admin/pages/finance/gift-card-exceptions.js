import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import GiftCardExceptionCard from '../../components/gift-cards/GiftCardExceptionCard';
import GiftCardExceptionFilters from '../../components/gift-cards/GiftCardExceptionFilters';
import {
  Button,
  EmptyState,
  ErrorState,
  InlineMessage,
  Pagination,
  Skeleton,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import {
  EMPTY_GIFT_CARD_EXCEPTION_FILTERS,
  GIFT_CARD_PAGE_SIZE,
} from '../../lib/gift-cards';

const DEFAULT_FILTERS = Object.freeze({
  ...EMPTY_GIFT_CARD_EXCEPTION_FILTERS,
  status: 'open',
});

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function GiftCardExceptionsPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [exceptions, setExceptions] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');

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
      if (filters.order) params.set('order', filters.order);

      try {
        const payload = await adminRequest(
          `/api/admin/gift-card-exceptions?${params.toString()}`,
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

        setExceptions(
          Array.isArray(payload?.exceptions) ? payload.exceptions : []
        );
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
            'We could not load gift card exceptions. Please try again.'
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

  const handleResolved = useCallback(() => {
    setNotice('Gift card exception resolved.');
    setReloadKey((key) => key + 1);
  }, []);

  const hasFilters = Boolean(filters.status || filters.order);

  return (
    <AdminShell
      admin={admin}
      title="Gift card exceptions"
      description="Review open shortfalls from gift-card refunds and chargebacks, and record how each one was resolved."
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
        {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}

        <InlineMessage tone="info">
          An exception is recorded when a refund or chargeback exceeds the
          gift card&apos;s remaining balance. Resolving one records how the
          shortfall was handled; the exception stays in the queue as resolved.
        </InlineMessage>

        <GiftCardExceptionFilters
          value={filters}
          onApply={applyFilters}
          loading={status === 'loading'}
        />

        <section aria-label="Gift card exceptions">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Exception queue</h2>
            {status === 'ready' ? (
              <p className="text-[13px] text-ink-muted">
                <span className="tabular-nums">{totalResults}</span>{' '}
                {totalResults === 1 ? 'exception' : 'exceptions'}
                {hasFilters ? ' match these filters' : ''}
              </p>
            ) : null}
          </div>

          {status === 'loading' ? (
            <div
              className="space-y-4"
              role="status"
              aria-live="polite"
            >
              <p className="sr-only">Loading gift card exceptions…</p>
              {[0, 1, 2].map((index) => (
                <div key={index} className="admin-panel p-5 sm:p-6">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="mt-3 h-5 w-56 max-w-full" />
                  <Skeleton className="mt-4 h-4 w-full" />
                  <Skeleton className="mt-2 h-4 w-2/3" />
                </div>
              ))}
            </div>
          ) : status === 'error' ? (
            <ErrorState
              title="We could not load gift card exceptions."
              description={error}
              onRetry={refreshList}
            />
          ) : exceptions.length === 0 ? (
            <EmptyState
              variant="inline"
              title={
                hasFilters
                  ? 'No gift-card exceptions match these filters.'
                  : 'There are no gift-card exceptions.'
              }
              description={
                filters.status === 'open'
                  ? 'There are no open shortfalls right now. Switch the status filter to see resolved exceptions.'
                  : 'Shortfalls from gift-card refunds and chargebacks will appear here.'
              }
              action={
                hasFilters ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => applyFilters(EMPTY_GIFT_CARD_EXCEPTION_FILTERS)}
                  >
                    Clear filters
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <ul
                className="space-y-4"
                aria-label="Gift card exception records"
              >
                {exceptions.map((exception) => (
                  <GiftCardExceptionCard
                    key={exception.id}
                    exception={exception}
                    onResolved={handleResolved}
                    onUnauthorized={handleUnauthorized}
                  />
                ))}
              </ul>

              {totalPages > 1 ? (
                <Pagination
                  className="mt-4"
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              ) : null}
            </>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
