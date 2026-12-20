import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  ANNOUNCEMENT_MAX_BODY_LENGTH,
  ANNOUNCEMENT_MAX_TITLE_LENGTH,
  EMPTY_ANNOUNCEMENT_FORM,
  announcementErrorMessage,
  normalizeAnnouncement,
  toAnnouncementFormValues,
  validateAnnouncementInput,
} from '../../lib/announcements-admin';

const EMPTY_ERRORS = {};

export default function AnnouncementForm({
  mode = 'create',
  announcement = null,
  onSaved,
  onCancel,
}) {
  const router = useRouter();
  const editing = mode === 'edit';
  const [form, setForm] = useState(() =>
    editing && announcement
      ? toAnnouncementFormValues(announcement)
      : { ...EMPTY_ANNOUNCEMENT_FORM }
  );
  const [errors, setErrors] = useState(EMPTY_ERRORS);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;

      const next = { ...current };

      delete next[field];

      return next;
    });
    setFormError('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validateAnnouncementInput(form);

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError(
        Object.values(validation.errors)[0] ||
          'Check the announcement details and try again.'
      );
      return;
    }

    setSaving(true);
    setErrors(EMPTY_ERRORS);
    setFormError('');

    try {
      const payload = await adminRequest(
        editing
          ? `/api/admin/announcements/${encodeURIComponent(
              announcement?.id || ''
            )}`
          : '/api/admin/announcements',
        {
          method: editing ? 'PATCH' : 'POST',
          body: validation.value,
        }
      );

      if (!payload?.announcement) {
        throw new Error(
          'The API returned an unexpected announcement response.'
        );
      }

      const saved = normalizeAnnouncement(payload.announcement);

      setForm(toAnnouncementFormValues(saved));
      setSaving(false);
      onSaved?.(saved, mode);
    } catch (requestError) {
      setSaving(false);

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

      setFormError(
        announcementErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not save that announcement. Please try again.'
        )
      );
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="admin-panel p-5 sm:p-6"
      noValidate
      aria-labelledby="announcement-form-heading"
    >
      <p className="admin-eyebrow">
        {editing ? 'Edit draft' : 'New announcement'}
      </p>
      <h2
        id="announcement-form-heading"
        className="mt-1 text-lg font-semibold"
      >
        {editing ? 'Edit announcement draft' : 'Create an announcement draft'}
      </h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
        Drafts do not send until you review the preview and confirm the send.
        {editing
          ? ' Only draft announcements can be edited.'
          : ' You can preview and adjust the draft before sending.'}
      </p>

      <div className="mt-4">
        <InlineMessage tone="info">
          Announcements are only delivered to users who have opted in to
          marketing notifications. Save the draft, then open its preview to
          see the estimated audience.
        </InlineMessage>
      </div>

      {formError ? (
        <InlineMessage tone="error" className="mt-4">
          {formError}
        </InlineMessage>
      ) : null}

      <div className="mt-5 space-y-5">
        <FormField
          label="Title"
          error={errors.title}
          required
          hint={`Used as the email subject · ${form.title.length}/${ANNOUNCEMENT_MAX_TITLE_LENGTH} characters`}
        >
          {({ id, describedBy, invalid, required }) => (
            <input
              id={id}
              name="title"
              type="text"
              value={form.title}
              maxLength={ANNOUNCEMENT_MAX_TITLE_LENGTH}
              required={required}
              onChange={(event) => updateField('title', event.target.value)}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          label="Message"
          error={errors.body}
          required
          hint={`Plain text for the email body · ${form.body.length}/${ANNOUNCEMENT_MAX_BODY_LENGTH.toLocaleString(
            'en-US'
          )} characters`}
        >
          {({ id, describedBy, invalid, required }) => (
            <textarea
              id={id}
              name="body"
              rows={10}
              value={form.body}
              maxLength={ANNOUNCEMENT_MAX_BODY_LENGTH}
              required={required}
              onChange={(event) => updateField('body', event.target.value)}
              className="admin-field h-auto min-h-[220px] resize-y py-3"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <fieldset className="rounded-2xl border border-line-soft p-4 sm:p-5">
          <legend className="px-1 text-base font-semibold text-ink">
            Audience
          </legend>
          <p className="text-[13px] leading-[18px] text-ink-muted">
            Leave both fields empty to address every user who has opted in to
            marketing notifications. When roles or user IDs are set, a user
            must match at least one of them.
          </p>

          <div className="mt-4 space-y-4">
            <FormField
              label="Audience roles"
              error={errors.roles || errors.audience}
              optional
              hint="Comma-separated role keys, for example traveller, guide. Role keys start with a lowercase letter and use 2–64 letters, numbers, underscores or hyphens."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  name="roles"
                  type="text"
                  value={form.roles}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="traveller, guide"
                  onChange={(event) => updateField('roles', event.target.value)}
                  className="admin-field font-mono"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              label="Audience user IDs"
              error={errors.userIds}
              optional
              hint="Comma- or line-separated 24-character hex user IDs. Users still need marketing notifications switched on to be included."
            >
              {({ id, describedBy, invalid }) => (
                <textarea
                  id={id}
                  name="userIds"
                  rows={3}
                  value={form.userIds}
                  spellCheck={false}
                  placeholder="64b7f0c2a1b2c3d4e5f60718"
                  onChange={(event) =>
                    updateField('userIds', event.target.value)
                  }
                  className="admin-field h-auto min-h-[96px] resize-y py-3 font-mono text-[13px]"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>
        </fieldset>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button type="submit" loading={saving}>
          {editing ? 'Save changes' : 'Create draft'}
        </Button>
        {editing && onCancel ? (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Discard changes
          </Button>
        ) : null}
      </div>
    </form>
  );
}
