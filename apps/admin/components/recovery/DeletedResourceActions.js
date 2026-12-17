import { useState } from 'react';
import { useRouter } from 'next/router';
import {
  Button,
  ConfirmDialog,
  FormField,
  InlineMessage,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  deletedResourceSubtitle,
  deletedResourceTitle,
  resourceTypeLabel,
  shortId,
  validateRestoreRequestCreateInput,
} from '../../lib/recovery';

export default function DeletedResourceActions({
  resourceType,
  resourceId,
  resource,
  onRequested,
  onPurged,
}) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (resource?.purgedAt) {
    return (
      <InlineMessage tone="info">
        This record has already been purged or anonymized and cannot be
        restored.
      </InlineMessage>
    );
  }

  const openRequest = () => {
    setReason('');
    setErrors({});
    setError('');
    setPendingAction('restore');
  };

  const openPurge = () => {
    setErrors({});
    setError('');
    setPendingAction('purge');
  };

  const closeDialog = () => {
    if (saving) return;
    setPendingAction(null);
    setError('');
  };

  const submitRequest = async () => {
    if (saving) return;

    setError('');

    const validation = validateRestoreRequestCreateInput({
      resourceType,
      resourceId,
      reason,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSaving(true);
    setError('');

    try {
      const payload = await adminRequest('/api/admin/restore-requests', {
        method: 'POST',
        body: validation.value,
      });

      if (!payload?.request) {
        throw new Error(
          'The API returned an unexpected restore request response.'
        );
      }

      setSaving(false);
      setPendingAction(null);
      setReason('');
      onRequested?.(payload.request);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          'We could not create that restore request. Please try again.'
      );
    }
  };

  const submitPurge = async () => {
    if (saving) return;

    setSaving(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/restore-requests/purge/${encodeURIComponent(
          resourceType
        )}/${encodeURIComponent(resourceId)}`,
        { method: 'DELETE' }
      );

      setSaving(false);
      setPendingAction(null);
      onPurged?.(payload);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          'We could not purge that record. Please try again.'
      );
    }
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <Button onClick={openRequest}>Request restore</Button>
        <Button variant="danger-subtle" onClick={openPurge}>
          Purge permanently
        </Button>
      </div>

      <ConfirmDialog
        open={pendingAction === 'restore'}
        onClose={closeDialog}
        title="Request restore?"
        description="This creates a pending restore request for this deleted record. A different admin must approve it; you cannot approve your own request."
        confirmLabel="Request restore"
        pendingLabel="Creating request…"
        tone="default"
        pending={saving}
        error={error}
        onConfirm={submitRequest}
      >
        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          <p className="text-sm text-ink">
            {resourceTypeLabel(resourceType)} ·{' '}
            {deletedResourceTitle(resourceType, resource)}
          </p>
          {deletedResourceSubtitle(resourceType, resource) ? (
            <p className="mt-1 break-all text-[13px] leading-[18px] text-ink-muted">
              {deletedResourceSubtitle(resourceType, resource)}
            </p>
          ) : null}
        </div>

        <div className="mt-4">
          <FormField
            id="restore-request-reason"
            label="Reason"
            error={errors.reason}
            hint="Explain why this record should be restored (5–500 characters)."
          >
            {({ id, describedBy, invalid }) => (
              <textarea
                id={id}
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="admin-field h-auto min-h-[112px] resize-y py-3"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={pendingAction === 'purge'}
        onClose={closeDialog}
        title="Permanently purge this record?"
        description="This permanently removes the deleted record and its Cloudinary assets. Users with reviews are anonymized instead. The API rejects purges before the retention period ends or while a restore request is pending."
        confirmLabel="Purge record"
        pendingLabel="Purging…"
        tone="danger"
        pending={saving}
        error={error}
        onConfirm={submitPurge}
      >
        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          <p className="break-all text-sm text-ink">
            {resourceTypeLabel(resourceType)} ·{' '}
            {deletedResourceTitle(resourceType, resource)}
          </p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            {shortId(resourceId, 12)}
          </p>
          <p className="mt-2 text-[13px] leading-[18px] text-danger">
            This action cannot be undone.
          </p>
        </div>
      </ConfirmDialog>
    </>
  );
}
