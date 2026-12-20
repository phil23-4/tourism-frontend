import { useState } from 'react';
import { Button, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  SUPPORT_REPLY_MAX_LENGTH,
  SUPPORT_REPLY_SUBJECT_MAX_LENGTH,
  validateSupportReplyInput,
} from '../../lib/support';

export default function SupportReplyForm({
  ticketId,
  ticketSubject = '',
  closed = false,
  onReplied,
  onError,
}) {
  const [body, setBody] = useState('');
  const [subject, setSubject] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const defaultSubject = `Re: ${ticketSubject || 'support ticket'}`;

  const submit = async (event) => {
    event.preventDefault();

    if (closed || submitting) return;

    const validation = validateSupportReplyInput({ body, subject });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const payload = await adminRequest(
        `/api/admin/support-tickets/${encodeURIComponent(ticketId)}/reply`,
        { method: 'POST', body: validation.value }
      );

      setBody('');
      setSubject('');
      onReplied?.(payload?.message);
    } catch (error) {
      onError?.(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-4">
      <FormField
        id="support-reply-body"
        label="Message"
        required
        error={errors.body}
        hint="Plain text. Line breaks are kept exactly as written."
      >
        {({ id, describedBy, invalid }) => (
          <>
            <textarea
              id={id}
              rows={6}
              value={body}
              maxLength={SUPPORT_REPLY_MAX_LENGTH}
              disabled={closed}
              readOnly={closed}
              placeholder={
                closed
                  ? 'Reopen this ticket before sending a reply.'
                  : 'Write a reply to the requester…'
              }
              onChange={(event) => setBody(event.target.value)}
              className="admin-field h-auto min-h-[150px] resize-y py-3"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
            <p className="mt-2 text-right text-[13px] tabular-nums leading-[18px] text-ink-muted">
              {body.length.toLocaleString('en-US')} /{' '}
              {SUPPORT_REPLY_MAX_LENGTH.toLocaleString('en-US')}
            </p>
          </>
        )}
      </FormField>

      <FormField
        id="support-reply-subject"
        label="Email subject"
        optional
        error={errors.subject}
        hint={`Leave blank to use “${defaultSubject}”.`}
      >
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            type="text"
            value={subject}
            maxLength={SUPPORT_REPLY_SUBJECT_MAX_LENGTH}
            disabled={closed}
            readOnly={closed}
            placeholder={defaultSubject}
            onChange={(event) => setSubject(event.target.value)}
            className="admin-field"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            autoComplete="off"
          />
        )}
      </FormField>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          variant="accent"
          loading={submitting}
          disabled={closed}
        >
          {closed ? 'Ticket closed' : 'Send reply'}
        </Button>
        {closed ? null : (
          <span className="text-[13px] leading-[18px] text-ink-muted">
            Sending a reply moves the ticket to pending.
          </span>
        )}
      </div>
    </form>
  );
}
