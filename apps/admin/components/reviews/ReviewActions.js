import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAdminCan } from '../AdminPermissionContext';
import { Button, ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';

const ACTION_COPY = {
  hide: {
    label: 'Hide review',
    variant: 'danger-subtle',
    title: 'Hide this review?',
    description:
      'The review is removed from public listings and no longer counts towards the tour or attraction rating. It remains available in the admin and can be restored.',
    confirmLabel: 'Hide review',
    pendingLabel: 'Hiding review…',
    tone: 'danger',
  },
  restore: {
    label: 'Restore review',
    variant: 'accent',
    title: 'Restore this review?',
    description:
      'The review is published again and counts towards the tour or attraction rating.',
    confirmLabel: 'Restore review',
    pendingLabel: 'Restoring review…',
    tone: 'accent',
  },
  delete: {
    label: 'Delete review',
    variant: 'danger-subtle',
    title: 'Delete this review?',
    description:
      'This soft-deletes the review and removes it from public listings and ratings. It can be restored from deleted records within the retention window.',
    confirmLabel: 'Delete review',
    pendingLabel: 'Deleting review…',
    tone: 'danger',
  },
};

export default function ReviewActions({
  review,
  onUpdated,
  onDeleted,
  stacked = false,
  size = 'sm',
}) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canManage = useAdminCan(['manageReviews']);

  if (!canManage || !review?.id) return null;

  const actions = [];

  if (review.status !== 'hidden') actions.push('hide');
  if (review.status !== 'published') actions.push('restore');
  actions.push('delete');

  const reviewActions = actions.filter((action) => action !== 'delete');
  const canDelete = actions.includes('delete');
  const copy = pendingAction ? ACTION_COPY[pendingAction] : null;

  const openAction = (action) => {
    setPendingAction(action);
    setReason('');
    setError('');
  };

  const closeDialog = () => {
    if (saving) return;
    setPendingAction(null);
    setReason('');
    setError('');
  };

  const execute = async () => {
    if (!pendingAction || saving) return;

    setSaving(true);
    setError('');

    try {
      let payload;

      if (pendingAction === 'delete') {
        payload = await adminRequest(
          `/api/admin/reviews/${encodeURIComponent(review.id)}`,
          {
            method: 'DELETE',
            body: { reason: reason.trim() },
          }
        );
      } else {
        const nextStatus =
          pendingAction === 'hide' ? 'hidden' : 'published';
        const trimmedReason = reason.trim();

        payload = await adminRequest(
          `/api/admin/reviews/${encodeURIComponent(review.id)}/status`,
          {
            method: 'PATCH',
            body: {
              status: nextStatus,
              ...(pendingAction === 'hide' && trimmedReason
                ? { reason: trimmedReason }
                : {}),
            },
          }
        );

        if (!payload?.review) {
          throw new Error('The API returned an unexpected review response.');
        }
      }

      setSaving(false);
      setPendingAction(null);
      setReason('');

      if (pendingAction === 'delete') {
        onDeleted?.(payload, pendingAction);
      } else {
        onUpdated?.(payload.review, pendingAction);
      }
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          'We could not update that review. Please try again.'
      );
    }
  };

  const reasonLabel =
    pendingAction === 'delete'
      ? 'Deletion reason'
      : 'Moderation reason';

  return (
    <>
      <div
        className={
          stacked
            ? 'flex flex-col gap-2'
            : 'flex flex-wrap justify-end gap-2'
        }
      >
        {reviewActions.map((action) => (
          <Button
            key={action}
            variant={ACTION_COPY[action].variant}
            size={size}
            className={stacked ? 'w-full' : ''}
            onClick={() => openAction(action)}
          >
            {ACTION_COPY[action].label}
          </Button>
        ))}

        {stacked && canDelete && reviewActions.length > 0 ? (
          <div
            className="my-1 border-t border-line-soft"
            aria-hidden="true"
          />
        ) : null}

        {canDelete ? (
          <Button
            variant={ACTION_COPY.delete.variant}
            size={size}
            className={stacked ? 'w-full' : ''}
            onClick={() => openAction('delete')}
          >
            {ACTION_COPY.delete.label}
          </Button>
        ) : null}
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={closeDialog}
        title={copy?.title || 'Update review'}
        description={copy?.description}
        confirmLabel={copy?.confirmLabel || 'Update review'}
        pendingLabel={copy?.pendingLabel}
        tone={copy?.tone || 'default'}
        pending={saving}
        error={error}
        onConfirm={execute}
      >
        {pendingAction === 'hide' || pendingAction === 'delete' ? (
          <FormField
            id={`review-reason-${review.id}`}
            label={reasonLabel}
            optional
            hint={
              pendingAction === 'delete'
                ? 'Stored on the deletion record.'
                : 'Shown in the moderation record.'
            }
          >
            {({ id, describedBy }) => (
              <textarea
                id={id}
                aria-describedby={describedBy}
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="admin-field h-auto min-h-[112px] resize-y py-3"
                placeholder={
                  pendingAction === 'delete'
                    ? 'Why is this review being deleted?'
                    : 'Why is this review being hidden?'
                }
              />
            )}
          </FormField>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
