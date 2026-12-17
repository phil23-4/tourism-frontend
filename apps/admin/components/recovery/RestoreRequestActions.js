import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  isOwnRestoreRequest,
  resourceTypeLabel,
  restoreRequestCanCancel,
  restoreRequestCanDecide,
  restoreRequestRequesterId,
  shortId,
} from '../../lib/recovery';

const ACTION_COPY = {
  approve: {
    label: 'Approve',
    variant: 'accent',
    title: 'Approve this restore request?',
    description:
      'This restores the entire deletion batch for this record. Parent records must already be active; the API rejects the approval otherwise.',
    confirmLabel: 'Approve restore',
    pendingLabel: 'Restoring…',
    tone: 'accent',
    success: 'The restore request has been approved and the record restored.',
  },
  reject: {
    label: 'Reject',
    variant: 'danger-subtle',
    title: 'Reject this restore request?',
    description:
      'This closes the request without restoring the record. The record remains deleted for the retention period.',
    confirmLabel: 'Reject request',
    pendingLabel: 'Rejecting…',
    tone: 'danger',
    success: 'The restore request has been rejected.',
  },
  cancel: {
    label: 'Cancel request',
    variant: 'soft',
    title: 'Cancel this restore request?',
    description:
      'This withdraws the pending request. A new request will be required to restore the record.',
    confirmLabel: 'Cancel request',
    pendingLabel: 'Cancelling…',
    tone: 'default',
    success: 'The restore request has been cancelled.',
  },
};

export default function RestoreRequestActions({
  request,
  currentUserId,
  onChanged,
}) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const own = isOwnRestoreRequest(request, currentUserId);
  const canDecide = restoreRequestCanDecide(request, currentUserId);
  const canCancel = restoreRequestCanCancel(request);
  const copy = pendingAction ? ACTION_COPY[pendingAction] : null;

  if (!canCancel && !canDecide) return null;

  const openAction = (action) => {
    setPendingAction(action);
    setNote('');
    setError('');
  };

  const closeDialog = () => {
    if (saving) return;
    setPendingAction(null);
    setError('');
  };

  const execute = async () => {
    if (!pendingAction || saving) return;

    setSaving(true);
    setError('');

    try {
      const payload =
        pendingAction === 'cancel'
          ? await adminRequest(
              `/api/admin/restore-requests/${encodeURIComponent(
                request.id
              )}`,
              { method: 'DELETE' }
            )
          : await adminRequest(
              `/api/admin/restore-requests/${encodeURIComponent(
                request.id
              )}`,
              {
                method: 'PATCH',
                body: {
                  status:
                    pendingAction === 'approve' ? 'approved' : 'rejected',
                  decisionReason: note.trim(),
                },
              }
            );

      if (!payload?.request) {
        throw new Error(
          'The API returned an unexpected restore request response.'
        );
      }

      setSaving(false);
      setPendingAction(null);
      onChanged?.(ACTION_COPY[pendingAction].success);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          'We could not update that restore request. Please try again.'
      );
    }
  };

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        {own ? (
          <p className="max-w-[200px] text-[13px] leading-[18px] text-ink-muted">
            Another admin must decide this request.
          </p>
        ) : null}
        {canDecide ? (
          <>
            <Button
              variant="accent"
              size="sm"
              onClick={() => openAction('approve')}
            >
              Approve
            </Button>
            <Button
              variant="danger-subtle"
              size="sm"
              onClick={() => openAction('reject')}
            >
              Reject
            </Button>
          </>
        ) : null}
        {canCancel ? (
          <Button
            variant="soft"
            size="sm"
            onClick={() => openAction('cancel')}
          >
            Cancel request
          </Button>
        ) : null}
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={closeDialog}
        title={copy?.title || 'Update restore request'}
        description={copy?.description}
        confirmLabel={copy?.confirmLabel || 'Update request'}
        pendingLabel={copy?.pendingLabel}
        tone={copy?.tone || 'default'}
        pending={saving}
        error={error}
        onConfirm={execute}
      >
        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          <p className="text-sm text-ink">
            {resourceTypeLabel(request.resourceType)} ·{' '}
            {shortId(request.resourceId)}
          </p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Requested by{' '}
            {request.requestedBy && typeof request.requestedBy === 'object'
              ? request.requestedBy.username || request.requestedBy.email
              : shortId(restoreRequestRequesterId(request), 10) ||
                'unknown requester'}
          </p>
          {request.reason ? (
            <p className="mt-2 text-[13px] leading-[18px] text-ink-soft">
              {request.reason}
            </p>
          ) : null}
        </div>

        {pendingAction === 'approve' || pendingAction === 'reject' ? (
          <div className="mt-4">
            <FormField
              id={`restore-decision-${request.id}`}
              label={
                pendingAction === 'approve'
                  ? 'Decision note'
                  : 'Decision reason'
              }
              optional
              hint="Stored on the request and recorded in the audit log."
            >
              {({ id, describedBy }) => (
                <textarea
                  id={id}
                  rows={3}
                  maxLength={500}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="admin-field h-auto min-h-[112px] resize-y py-3"
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
