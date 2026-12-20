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
  announcementErrorMessage,
  formatAnnouncementDateTime,
  fromDateTimeLocal,
  isAnnouncementCancellable,
  isAnnouncementSendable,
  normalizeAnnouncement,
  validateSendAnnouncementInput,
} from '../../lib/announcements-admin';

function cancelDescription(announcement) {
  if (announcement.status === 'sending') {
    return 'The worker is already queueing notifications. Cancelling stops the remaining deliveries and marks pending notifications as skipped.';
  }

  if (announcement.status === 'scheduled' && announcement.scheduledAt) {
    const when = formatAnnouncementDateTime(announcement.scheduledAt);

    return `The scheduled send${
      when ? ` for ${when}` : ''
    } will be stopped and pending notifications will be marked as skipped.`;
  }

  if (announcement.status === 'failed') {
    return 'This failed announcement will be cancelled and can no longer be retried.';
  }

  return 'This draft will be cancelled and can no longer be sent.';
}

export default function AnnouncementSendPanel({
  announcement,
  onUpdated,
}) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [scheduledLocal, setScheduledLocal] = useState('');
  const [errors, setErrors] = useState({});
  const [actionError, setActionError] = useState('');
  const [sending, setSending] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelPending, setCancelPending] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const sendable = isAnnouncementSendable(announcement);
  const cancellable = isAnnouncementCancellable(announcement);

  if (!sendable && !cancellable) return null;

  const handleSend = async (event) => {
    event.preventDefault();

    if (sending || !sendable) return;

    let scheduledAt = null;
    const local = scheduledLocal.trim();

    if (local) {
      scheduledAt = fromDateTimeLocal(local);

      if (!scheduledAt) {
        const scheduledError = {
          scheduledAt:
            'Enter a valid date and time, or leave it blank to send as soon as possible.',
        };

        setErrors(scheduledError);
        setActionError(scheduledError.scheduledAt);
        return;
      }
    }

    const validation = validateSendAnnouncementInput({
      confirm,
      scheduledAt,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      setActionError(
        Object.values(validation.errors)[0] ||
          'Confirm the send before submitting.'
      );
      return;
    }

    setSending(true);
    setErrors({});
    setActionError('');

    try {
      const payload = await adminRequest(
        `/api/admin/announcements/${encodeURIComponent(
          announcement.id
        )}/send`,
        {
          method: 'POST',
          body: validation.value,
        }
      );

      if (!payload?.announcement) {
        throw new Error(
          'The API returned an unexpected announcement response.'
        );
      }

      setSending(false);
      setConfirm(false);
      setScheduledLocal('');
      onUpdated?.(normalizeAnnouncement(payload.announcement), 'scheduled');
    } catch (requestError) {
      setSending(false);

      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      if (
        requestError?.errors &&
        typeof requestError.errors === 'object' &&
        !Array.isArray(requestError.errors)
      ) {
        setErrors(requestError.errors);
      }

      setActionError(
        announcementErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not schedule that announcement. Please try again.'
        )
      );
    }
  };

  const openCancel = () => {
    if (cancelPending) return;

    setCancelError('');
    setCancelOpen(true);
  };

  const closeCancel = () => {
    if (cancelPending) return;

    setCancelOpen(false);
    setCancelError('');
  };

  const handleCancel = async () => {
    if (cancelPending || !cancellable) return;

    setCancelPending(true);
    setCancelError('');

    try {
      const payload = await adminRequest(
        `/api/admin/announcements/${encodeURIComponent(
          announcement.id
        )}/cancel`,
        { method: 'POST' }
      );

      if (!payload?.announcement) {
        throw new Error(
          'The API returned an unexpected announcement response.'
        );
      }

      setCancelPending(false);
      setCancelOpen(false);
      onUpdated?.(normalizeAnnouncement(payload.announcement), 'cancelled');
    } catch (requestError) {
      setCancelPending(false);

      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setCancelError(
        announcementErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not cancel that announcement. Please try again.'
        )
      );
    }
  };

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="announcement-send-heading"
    >
      <p className="admin-eyebrow">Delivery</p>
      <h2
        id="announcement-send-heading"
        className="mt-1 text-lg font-semibold"
      >
        {sendable ? 'Send announcement' : 'Cancel sending'}
      </h2>

      {sendable ? (
        <>
          <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
            Sending is handled by a background worker. Submitting sets the
            announcement status to scheduled; the worker later moves it to
            sending and then sent, and it is not delivered instantly.
          </p>

          {actionError ? (
            <InlineMessage tone="error" className="mt-4">
              {actionError}
            </InlineMessage>
          ) : null}

          <form onSubmit={handleSend} className="mt-5 space-y-5" noValidate>
            <label
              htmlFor="announcement-send-confirm"
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line-soft bg-surface-raised p-4"
            >
              <input
                id="announcement-send-confirm"
                name="confirm"
                type="checkbox"
                checked={confirm}
                onChange={(event) => {
                  setConfirm(event.target.checked);
                  setErrors((current) => {
                    if (!current.confirm) return current;

                    const next = { ...current };

                    delete next.confirm;

                    return next;
                  });
                  setActionError('');
                }}
                aria-describedby="announcement-send-confirm-hint"
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-field text-accent focus:ring-2 focus:ring-accent"
              />
              <span>
                <span className="block text-sm font-medium text-ink">
                  I have reviewed the audience preview and confirm this
                  announcement should be sent
                </span>
                <span
                  id="announcement-send-confirm-hint"
                  className="mt-1 block text-[13px] leading-[18px] text-ink-muted"
                >
                  Only users with marketing notifications switched on will be
                  included. You must tick this box before the send button is
                  enabled.
                </span>
              </span>
            </label>

            <FormField
              label="Schedule for later"
              error={errors.scheduledAt}
              optional
              hint="Leave blank to let the worker send as soon as possible. The time uses your browser's local timezone."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  name="scheduledAt"
                  type="datetime-local"
                  value={scheduledLocal}
                  onChange={(event) => {
                    setScheduledLocal(event.target.value);
                    setErrors((current) => {
                      if (!current.scheduledAt) return current;

                      const next = { ...current };

                      delete next.scheduledAt;

                      return next;
                    });
                    setActionError('');
                  }}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                loading={sending}
                disabled={!confirm || sending}
              >
                {scheduledLocal.trim()
                  ? 'Schedule announcement'
                  : 'Send announcement'}
              </Button>
              <p className="text-[13px] leading-[18px] text-ink-muted">
                Submitting sets the status to scheduled, not sent.
              </p>
            </div>
          </form>
        </>
      ) : null}

      {cancellable ? (
        <div
          className={`${
            sendable ? 'mt-6 border-t border-line-soft pt-5' : 'mt-4'
          } flex flex-wrap items-center justify-between gap-3`}
        >
          <p className="max-w-2xl text-[13px] leading-[18px] text-ink-muted">
            Cancelling stops this announcement and marks pending notifications
            as skipped. This cannot be undone.
          </p>
          <Button type="button" variant="danger-subtle" onClick={openCancel}>
            Cancel announcement
          </Button>
        </div>
      ) : null}

      <ConfirmDialog
        open={cancelOpen}
        onClose={closeCancel}
        title="Cancel this announcement?"
        description={cancelDescription(announcement)}
        confirmLabel="Cancel announcement"
        pendingLabel="Cancelling…"
        cancelLabel="Keep announcement"
        tone="danger"
        pending={cancelPending}
        error={cancelError}
        onConfirm={handleCancel}
      />
    </section>
  );
}
