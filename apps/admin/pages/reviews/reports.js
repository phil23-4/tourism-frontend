import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import ReportActions from '../../components/reviews/ReportActions';
import { ReviewReportStatusBadge } from '../../components/reviews/ReviewStatusBadge';
import ReviewTabs from '../../components/reviews/ReviewTabs';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  InlineMessage,
  Pagination,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import {
  REVIEW_REPORT_PAGE_SIZE,
  REVIEW_REPORT_REASON_LABELS,
  REVIEW_REPORT_REASONS,
  REVIEW_REPORT_STATUSES,
  REVIEW_REPORT_STATUS_LABELS,
  formatReviewDateTime,
  getReportReview,
  getReportReviewId,
  reportReporterName,
  reviewAuthorName,
  reviewTargetLabel,
  truncateText,
} from '../../lib/reviews';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  ...REVIEW_REPORT_STATUSES.map((status) => ({
    value: status,
    label: REVIEW_REPORT_STATUS_LABELS[status],
  })),
];

const REASON_FILTERS = [
  { value: '', label: 'All' },
  ...REVIEW_REPORT_REASONS.map((reason) => ({
    value: reason,
    label: REVIEW_REPORT_REASON_LABELS[reason],
  })),
];

const DEFAULT_FILTERS = { status: 'pending', reason: '' };

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function ReviewReportsPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [reports, setReports] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(REVIEW_REPORT_PAGE_SIZE),
      });

      if (filters.status) params.set('status', filters.status);
      if (filters.reason) params.set('reason', filters.reason);

      try {
        const payload = await adminRequest(
          `/api/admin/reviews/reports?${params.toString()}`,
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

        setReports(Array.isArray(payload?.reports) ? payload.reports : []);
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
            'We could not load review reports. Please try again.'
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

  const updateFilters = (patch) => {
    setNotice('');
    setPage(1);
    setFilters((current) => ({ ...current, ...patch }));
  };

  const clearFilters = () => {
    setNotice('');
    setPage(1);
    setFilters({ status: '', reason: '' });
  };

  const handleReportUpdated = (updatedReport, updatedReview, decision) => {
    const outcome = decision.status === 'resolved' ? 'resolved' : 'dismissed';
    let message = `The report has been ${outcome}.`;

    if (decision.action === 'hide') {
      message = `The report has been ${outcome} and the review hidden.`;
    } else if (decision.action === 'restore') {
      message = `The report has been ${outcome} and the review restored.`;
    }

    setNotice(message);
    setReloadKey((key) => key + 1);
  };

  const columns = [
    {
      key: 'review',
      header: 'Reported review',
      cellClassName: 'align-top',
      render: (report) => {
        const review = getReportReview(report);
        const reviewId = getReportReviewId(report);
        const excerpt = review
          ? `“${truncateText(review.review, 120)}”`
          : 'Review details unavailable';

        return (
          <div className="min-w-[220px] max-w-[380px]">
            {reviewId ? (
              <Link
                href={`/reviews/${encodeURIComponent(reviewId)}`}
                className="font-medium text-ink underline-offset-4 hover:underline"
              >
                {excerpt}
              </Link>
            ) : (
              <p className="font-medium text-ink">{excerpt}</p>
            )}
            {review ? (
              <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                {reviewAuthorName(review)} · {reviewTargetLabel(review)}
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'reporter',
      header: 'Reporter',
      cellClassName: 'align-top',
      render: (report) => (
        <span className="text-ink">{reportReporterName(report)}</span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      cellClassName: 'align-top',
      render: (report) => (
        <div className="min-w-[160px] max-w-[260px]">
          <p className="font-medium text-ink">
            {REVIEW_REPORT_REASON_LABELS[report.reason] || report.reason}
          </p>
          {report.details ? (
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              {truncateText(report.details, 160)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (report) => (
        <div className="min-w-[150px] space-y-1.5">
          <ReviewReportStatusBadge status={report.status} />
          {report.resolution ? (
            <p className="text-[13px] leading-[18px] text-ink-muted">
              {truncateText(report.resolution, 120)}
            </p>
          ) : null}
          {report.resolvedAt ? (
            <p className="text-[13px] leading-[18px] text-ink-muted">
              {formatReviewDateTime(report.resolvedAt)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cellClassName: 'align-top',
      render: (report) => (
        <ReportActions report={report} onUpdated={handleReportUpdated} />
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Review reports"
      description="Resolve or dismiss reports and moderate reported reviews."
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
              Report status
            </p>
            <FilterChips
              label="Filter reports by status"
              options={STATUS_FILTERS}
              value={filters.status}
              onChange={(value) => updateFilters({ status: value })}
            />
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Reason
            </p>
            <FilterChips
              label="Filter reports by reason"
              options={REASON_FILTERS}
              value={filters.reason}
              onChange={(value) => updateFilters({ reason: value })}
            />
          </div>
        </div>

        <div className="mt-4">
          <Button variant="soft" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <DataTable
          caption="Review reports"
          columns={columns}
          rows={reports}
          loading={status === 'loading'}
          loadingLabel="Loading review reports…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load review reports."
          onRetry={() => {
            setNotice('');
            setReloadKey((key) => key + 1);
          }}
          empty={
            <EmptyState
              variant="inline"
              title="No reports match these filters."
              description="Try another report status or reason."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[1120px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'report' : 'reports'}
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
