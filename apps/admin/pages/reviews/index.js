import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import ReviewStatusBadge from '../../components/reviews/ReviewStatusBadge';
import ReviewTabs from '../../components/reviews/ReviewTabs';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  InlineMessage,
  Pagination,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import {
  REVIEW_PAGE_SIZE,
  REVIEW_SORT_OPTIONS,
  REVIEW_STATUS_FILTER_LABELS,
  REVIEW_STATUS_FILTERS,
  getReviewTarget,
  reviewAuthorName,
  reviewTargetLabel,
  reviewTargetPublicPath,
  reviewTargetType,
  reviewTargetTypeLabel,
  truncateText,
} from '../../lib/reviews';

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || 'https://visit-zimbabwe.com';

const STATUS_FILTERS = REVIEW_STATUS_FILTERS.map((value) => ({
  value,
  label: REVIEW_STATUS_FILTER_LABELS[value],
}));

const RATING_FILTERS = [
  { value: '', label: 'All' },
  ...[5, 4, 3, 2, 1].map((rating) => ({
    value: String(rating),
    label: String(rating),
  })),
];

const DEFAULT_FILTERS = { status: 'all', rating: '' };
const DEFAULT_SORT = '-createdAt';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function ReviewsPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (router.query.notice !== 'deleted') return;

    setNotice('The review has been deleted.');
    router.replace('/reviews', undefined, { shallow: true });
  }, [router, router.query.notice]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(REVIEW_PAGE_SIZE),
        sortBy,
      });

      if (filters.status) params.set('status', filters.status);
      if (filters.rating) params.set('rating', filters.rating);

      try {
        const payload = await adminRequest(
          `/api/admin/reviews?${params.toString()}`,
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

        setReviews(Array.isArray(payload?.reviews) ? payload.reviews : []);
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
            'We could not load reviews. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, router, sortBy, reloadKey]);

  const updateFilters = (patch) => {
    setNotice('');
    setPage(1);
    setFilters((current) => ({ ...current, ...patch }));
  };

  const clearFilters = () => {
    setNotice('');
    setPage(1);
    setFilters(DEFAULT_FILTERS);
    setSortBy(DEFAULT_SORT);
  };

  const columns = [
    {
      key: 'review',
      header: 'Review',
      cellClassName: 'align-top',
      render: (review) => (
        <div className="min-w-[240px] max-w-[420px]">
          <Link
            href={`/reviews/${encodeURIComponent(review.id)}`}
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            “{truncateText(review.review, 140) || 'Review unavailable'}”
          </Link>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            {reviewAuthorName(review)}
          </p>
        </div>
      ),
    },
    {
      key: 'target',
      header: 'Target',
      cellClassName: 'align-top',
      render: (review) => {
        const target = getReviewTarget(review);
        const type = reviewTargetType(review);
        const path = reviewTargetPublicPath(review);
        const label = reviewTargetLabel(review);

        return (
          <div className="min-w-[150px]">
            <p className="font-medium text-ink">
              {path ? (
                <a
                  href={`${WEB_URL}${path}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  {label}
                </a>
              ) : (
                label
              )}
            </p>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              {target ? reviewTargetTypeLabel(type) : 'Target unavailable'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'rating',
      header: 'Rating',
      align: 'right',
      cellClassName: 'align-top',
      render: (review) => (
        <span className="font-medium text-ink tabular-nums">
          {Number(review.rating).toFixed(1)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (review) => (
        <div className="min-w-[130px] space-y-1.5">
          <ReviewStatusBadge status={review.status} />
          {Number(review.reportedCount) > 0 ? (
            <p className="text-[13px] leading-[18px] text-ink-muted">
              {review.reportedCount}{' '}
              {Number(review.reportedCount) === 1 ? 'report' : 'reports'}
            </p>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Reviews"
      description="Review traveller feedback and moderate reported content."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={() => {
            setNotice('');
            setReloadKey((key) => key + 1);
          }}
        >
          Refresh
        </Button>
      }
    >
      <ReviewTabs />

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="admin-panel mt-4 p-5 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Review status
            </p>
            <FilterChips
              label="Filter reviews by status"
              options={STATUS_FILTERS}
              value={filters.status}
              onChange={(value) => updateFilters({ status: value })}
            />
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Rating
            </p>
            <FilterChips
              label="Filter reviews by rating"
              options={RATING_FILTERS}
              value={filters.rating}
              onChange={(value) => updateFilters({ rating: value })}
            />
          </div>
        </div>

        <div className="mt-5 grid max-w-xl gap-4 sm:grid-cols-2">
          <FormField id="reviews-sort" label="Sort">
            {({ id }) => (
              <select
                id={id}
                value={sortBy}
                onChange={(event) => {
                  setNotice('');
                  setPage(1);
                  setSortBy(event.target.value);
                }}
                className="admin-field"
              >
                {REVIEW_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        </div>

        <div className="mt-4">
          <Button variant="soft" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <DataTable
          caption="Reviews"
          columns={columns}
          rows={reviews}
          loading={status === 'loading'}
          loadingLabel="Loading reviews…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load reviews."
          onRetry={() => {
            setNotice('');
            setReloadKey((key) => key + 1);
          }}
          empty={
            <EmptyState
              variant="inline"
              title="No reviews match these filters."
              description="Try another review status, rating or sort order."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[900px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'review' : 'reviews'}
          </p>
          {totalPages > 1 ? (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => {
                setNotice('');
                setPage(nextPage);
              }}
            />
          ) : null}
        </div>
      ) : null}
    </AdminShell>
  );
}
