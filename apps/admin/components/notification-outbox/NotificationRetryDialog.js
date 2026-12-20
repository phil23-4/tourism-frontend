import { useEffect, useState } from 'react';
import { ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  NOTIFICATION_RETRY_REASON_MAX_LENGTH,
  notificationChannelLabel,
  notificationErrorMessage,
  validateNotificationRetryInput,
} from '../../lib/notification-outbox';

export default function NotificationRetryDialog({
  open,
  notification,
  onClose,
  onRetried,
  onUnauthorized,
  onStale,
}) {
  const [reason, setReason] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason('');
    setFieldError('');
    setError('');
  }, [open]);

  const confirmRetry = async () => {
    if (!notification?.id || pending) return;

    const validation = validateNotificationRetryInput({ reason });

    if (!validation.valid) {
      setFieldError(Object.values(validation.errors)[0]);
      return;
    }

    setPending(true);
    setError('');
    setFieldError('');

    try {
      const payload = await adminRequest(
        `/api/admin/notification-outbox/${encodeURIComponent(
          notification.id
        )}/retry`,
        { method: 'POST', body: validation.value }
      );

      if (!payload?.notification?.id) {
        throw new Error(
          'The API returned an unexpected notification response.'
        );
      }

      setPending(false);
      onRetried?.(payload.notification);
    } catch (requestError) {
      setPending(false);

      if (requestError?.status === 401) {
        await onUnauthorized?.();
        return;
      }

      const message = notificationErrorMessage(
        requestError,
        'We could not retry that notification. Please try again.'
      );

      if (
        requestError?.status === 404 ||
        (requestError?.status === 409 &&
          requestError?.errorCode === 'NOTIFICATION_NOT_RETRYABLE')
      ) {
        onStale?.(message);
        return;
      }

      setError(message);
    }
  };

  const channel = notificationChannelLabel(notification?.channel);
  const recipient = notification?.recipient
    ? ` to ${notification.recipient}`
    : '';

  return (
    <ConfirmDialog
      open={open}
      onClose={() => {
        if (pending) return;
        onClose?.();
      }}
      title="Retry this delivery?"
      description={`The ${channel} delivery${recipient} will be queued for another attempt now. Its last error is cleared and the retry count is increased.`}
      confirmLabel="Retry delivery"
      pendingLabel="Retrying…"
      pending={pending}
      error={error}
      onConfirm={confirmRetry}
    >
      <FormField
        id="notification-retry-reason"
        label="Reason"
        optional
        error={fieldError}
        hint={`Recorded in the audit log for this retry. Up to ${NOTIFICATION_RETRY_REASON_MAX_LENGTH} characters.`}
      >
        {({ id, describedBy }) => (
          <textarea
            id={id}
            rows={3}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (fieldError) setFieldError('');
              if (error) setError('');
            }}
            maxLength={NOTIFICATION_RETRY_REASON_MAX_LENGTH}
            className="admin-field"
            aria-describedby={describedBy}
          />
        )}
      </FormField>
    </ConfirmDialog>
  );
}
