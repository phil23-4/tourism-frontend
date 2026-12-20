import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAdminCan } from '../AdminPermissionContext';
import { Button, ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  REVIEW_REPORT_ACTIONS,
  REVIEW_REPORT_ACTION_LABELS,
  REVIEW_REPORT_STATUSES,
  REVIEW_REPORT_STATUS_LABELS,
  getReportReview,
  reviewAuthorName,
  reviewStatusLabel,
  reviewTargetLabel,
  truncateText,
} from '../../lib/reviews';

const ACTION_TONES = {
  hide: 'danger',
  restore: 'accent',
  none: 'default',
};

export default function ReportActions({
  report,
  onUpdated,
  size = 'sm',
  className = '',
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [decisionStatus, setDecisionStatus] = useState('resolved');
  const [action, setAction] = useState('hide');
  const [resolution, setResolution] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canManage = useAdminCan(['manageReviews']);

  if (!canManage || !report?.id || report.status !== 'pending') return null;

  const review = getReportReview(report);

  const openDialog = () => {
    setDecisionStatus('resolved');
    setAction(
      review?.status && review.status !== 'hidden' ? 'hide' : 'none'
    );
    setResolution('');
    setError('');
    setOpen(true);
  };

  const closeDialog = () => {
    if (saving) return;
    setOpen(false);
    setError('');
  };

  const execute = async () => {
    if (saving) return;

    setSaving(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/reviews/reports/${encodeURIComponent(report.id)}`,
        {
          method: 'PATCH',
          body: {
            status: decisionStatus,
            action,
            ...(resolution.trim() ? { resolution: resolution.trim() } : {}),
          },
        }
      );

      if (!payload?.report) {
        throw new Error(
          'The API returned an unexpected review report response.'
        );
      }

      setSaving(false);
      setOpen(false);
      onUpdated?.(payload.report, payload.review, {
        status: decisionStatus,
        action,
      });
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          'We could not save that report decision. Please try again.'
      );
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        size={size}
        className={className}
        onClick={openDialog}
      >
        Review report
      </Button>

      <ConfirmDialog
        open={open}
        onClose={closeDialog}
        title="Review this report"
        description="Choose the report outcome and whether the reported review should change."
        confirmLabel="Save decision"
        pendingLabel="Saving decision…"
        tone={ACTION_TONES[action] || 'default'}
        pending={saving}
        error={error}
        onConfirm={execute}
      >
        <div className="space-y-5">
          {review ? (
            <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
              <p className="text-[13px] font-medium text-ink-soft">
                Reported review
              </p>
              <p className="mt-1 text-sm leading-[22px] text-ink">
                “{truncateText(review.review, 180)}”
              </p>
              <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">
                {reviewAuthorName(review)} · {reviewTargetLabel(review)} ·{' '}
                {reviewStatusLabel(review.status)}
              </p>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">
              The reported review details are unavailable.
            </p>
          )}

          <FormField
            id={`report-${report.id}-outcome`}
            label="Report outcome"
            hint="Resolved closes the report as actioned; dismissed rejects it."
          >
            {({ id, describedBy }) => (
              <select
                id={id}
                aria-describedby={describedBy}
                value={decisionStatus}
                onChange={(event) => {
                  const nextStatus = event.target.value;
                  setDecisionStatus(nextStatus);

                  // Dismissing a report should not accidentally hide the
                  // review just because hide was the resolved default.
                  if (nextStatus === 'dismissed' && action === 'hide') {
                    setAction('none');
                  }
                }}
                className="admin-field"
              >
                {REVIEW_REPORT_STATUSES.filter(
                  (status) => status !== 'pending'
                ).map((status) => (
                  <option key={status} value={status}>
                    {REVIEW_REPORT_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id={`report-${report.id}-action`}
            label="Review action"
            hint="Hide removes the review from public listings and ratings. Restore publishes it again."
          >
            {({ id, describedBy }) => (
              <select
                id={id}
                aria-describedby={describedBy}
                value={action}
                onChange={(event) => setAction(event.target.value)}
                className="admin-field"
              >
                {REVIEW_REPORT_ACTIONS.map((value) => (
                  <option key={value} value={value}>
                    {REVIEW_REPORT_ACTION_LABELS[value]}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id={`report-${report.id}-resolution`}
            label="Resolution note"
            optional
            hint="Stored on the report record and audit trail."
          >
            {({ id, describedBy }) => (
              <textarea
                id={id}
                aria-describedby={describedBy}
                rows={3}
                maxLength={1000}
                value={resolution}
                onChange={(event) => setResolution(event.target.value)}
                className="admin-field h-auto min-h-[112px] resize-y py-3"
                placeholder="Explain the decision"
              />
            )}
          </FormField>
        </div>
      </ConfirmDialog>
    </>
  );
}
