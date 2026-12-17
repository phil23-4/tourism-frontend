import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../components/AdminShell';
import RecordAuditTimeline from '../../components/audit/RecordAuditTimeline';
import ReportActions from '../../components/reviews/ReportActions';
import ReviewActions from '../../components/reviews/ReviewActions';
import ReviewStatusBadge, {
  ReviewReportStatusBadge,
} from '../../components/reviews/ReviewStatusBadge';
import ReviewTabs from '../../components/reviews/ReviewTabs';
import {
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import {
  REVIEW_REPORT_REASON_LABELS,
  formatReviewDateTime,
  getReviewReference,
  reportReporterName,
  reviewAuthorName,
  reviewTargetLabel,
  reviewTargetPublicPath,
  reviewTargetType,
  reviewTargetTypeLabel,
} from '../../lib/reviews';

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || 'https://visit-zimbabwe.com';

function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
        {children}
      </dd>
    </div>
  );
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      reviewId: String(context.params.reviewId),
    },
  };
}

export default function ReviewDetailPage({ admin, reviewId }) {
  const router = useRouter();
  const [review, setReview] = useState(null);
  const [reports, setReports] = useState([]);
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

      try {
        const payload = await adminRequest(
          `/api/admin/reviews/${encodeURIComponent(reviewId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.review) {
          throw new Error('The API returned an unexpected review response.');
        }

        setReview(payload.review);
        setReports(Array.isArray(payload.reports) ? payload.reports : []);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that review. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, reviewId, router]);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Review details"
        description="Moderation record and reports for this review."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading review…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-5/6" />
            <Skeleton className="mt-2 h-4 w-2/3" />
            <div className="mt-7 grid gap-5 sm:grid-cols-3">
              {[0, 1, 2].map((index) => (
                <div key={index}>
                  <Skeleton className="h-2.5 w-20" />
                  <Skeleton className="mt-3 h-4 w-32 max-w-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !review) {
    return (
      <AdminShell
        admin={admin}
        title="Review details"
        description="Moderation record and reports for this review."
      >
        <ErrorState
          title="We could not load that review."
          description={
            error ||
            'The review may have been removed. Return to the review list to try again.'
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        >
          <Link
            href="/reviews"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to reviews
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const reference = getReviewReference(review);
  const targetPath = reviewTargetPublicPath(review);
  const targetType = reviewTargetType(review);

  const handleReviewUpdated = (updatedReview, action) => {
    setReview((current) => ({
      ...current,
      ...updatedReview,
      target: updatedReview?.target || current?.target,
    }));
    setError('');
    setNotice(
      action === 'hide'
        ? 'The review has been hidden.'
        : 'The review has been restored.'
    );
  };

  const handleReviewDeleted = () => {
    router.push('/reviews?notice=deleted');
  };

  const handleReportUpdated = (
    updatedReport,
    updatedReview,
    decision
  ) => {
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

  return (
    <AdminShell
      admin={admin}
      title="Review details"
      description="Moderation record and reports for this review."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ReviewTabs />
        <Link
          href="/reviews"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          Back to reviews
        </Link>
      </div>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 xl:order-1">
          <section className="admin-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="admin-eyebrow">
                  Review {reference || 'reference pending'}
                </p>
                <h2 className="mt-2 text-xl font-semibold leading-snug sm:text-2xl">
                  “{review.review}”
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ReviewStatusBadge status={review.status} />
              </div>
            </div>

            <dl className="mt-6 grid gap-5 border-t border-line-soft pt-6 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="Author">
                {reviewAuthorName(review)}
              </DetailItem>
              <DetailItem label="Target">
                {targetPath ? (
                  <a
                    href={`${WEB_URL}${targetPath}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-ink underline underline-offset-4"
                  >
                    {reviewTargetLabel(review)}
                  </a>
                ) : (
                  reviewTargetLabel(review)
                )}
                {targetType ? (
                  <span className="block text-[13px] leading-[18px] text-ink-muted">
                    {reviewTargetTypeLabel(targetType)}
                  </span>
                ) : null}
              </DetailItem>
              <DetailItem label="Rating">
                <span className="tabular-nums">
                  {Number(review.rating).toFixed(1)} / 5
                </span>
              </DetailItem>
              <DetailItem label="Reports">
                <span className="tabular-nums">
                  {Number(review.reportedCount) || 0}
                </span>
              </DetailItem>
              {review.moderationReason ? (
                <DetailItem label="Moderation reason">
                  {review.moderationReason}
                </DetailItem>
              ) : null}
              {review.moderatedAt ? (
                <DetailItem label="Moderated">
                  {formatReviewDateTime(review.moderatedAt)}
                </DetailItem>
              ) : null}
            </dl>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Reports for this review</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Reports are reviewed from the moderation queue or directly below.
            </p>

            {reports.length === 0 ? (
              <p className="mt-4 text-sm leading-[22px] text-ink-muted">
                No reports have been filed for this review.
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {reports.map((report) => (
                  <li
                    key={report.id}
                    className="rounded-2xl border border-line-soft bg-surface-raised p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {REVIEW_REPORT_REASON_LABELS[report.reason] ||
                            report.reason}
                        </p>
                        <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                          Reported by {reportReporterName(report)}
                        </p>
                      </div>
                      <ReviewReportStatusBadge status={report.status} />
                    </div>

                    {report.details ? (
                      <p className="mt-3 text-sm leading-[22px] text-ink-soft">
                        {report.details}
                      </p>
                    ) : null}

                    {report.resolution ? (
                      <p className="mt-2 text-sm leading-[22px] text-ink-soft">
                        <span className="font-medium text-ink">
                          Resolution:
                        </span>{' '}
                        {report.resolution}
                      </p>
                    ) : null}

                    {report.resolvedAt ? (
                      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                        {formatReviewDateTime(report.resolvedAt)}
                      </p>
                    ) : null}

                    {report.status === 'pending' ? (
                      <div className="mt-3">
                        <ReportActions
                          report={report}
                          onUpdated={handleReportUpdated}
                        />
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Moderation</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Changes are recorded in the audit trail. Hidden reviews stay in
              the admin and can be restored.
            </p>
            <div className="mt-4">
              <ReviewActions
                review={review}
                onUpdated={handleReviewUpdated}
                onDeleted={handleReviewDeleted}
                stacked
                size="md"
              />
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline
          resourceType="review"
          resourceId={review.id}
        />
      </div>
    </AdminShell>
  );
}
