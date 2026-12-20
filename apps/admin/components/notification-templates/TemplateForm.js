import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  EMPTY_NOTIFICATION_TEMPLATE_FORM,
  NOTIFICATION_TEMPLATE_CHANNELS,
  NOTIFICATION_TEMPLATE_CHANNEL_LABELS,
  NOTIFICATION_TEMPLATE_HTML_MAX_LENGTH,
  NOTIFICATION_TEMPLATE_SUBJECT_MAX_LENGTH,
  NOTIFICATION_TEMPLATE_TEXT_MAX_LENGTH,
  normalizeNotificationTemplate,
  notificationTemplateErrorMessage,
  notificationTemplateToFormValues,
  validateNotificationTemplateForm,
  validateNotificationTemplateUpdate,
} from '../../lib/notification-templates';

function createInitialForm(initialValues) {
  const source =
    initialValues && typeof initialValues === 'object' ? initialValues : {};

  return {
    ...EMPTY_NOTIFICATION_TEMPLATE_FORM,
    key: typeof source.key === 'string' ? source.key : '',
    channel: NOTIFICATION_TEMPLATE_CHANNELS.includes(source.channel)
      ? source.channel
      : EMPTY_NOTIFICATION_TEMPLATE_FORM.channel,
    locale:
      typeof source.locale === 'string' && source.locale
        ? source.locale
        : EMPTY_NOTIFICATION_TEMPLATE_FORM.locale,
  };
}

export default function TemplateForm({
  mode = 'create',
  template = null,
  initialValues = null,
  onSaved,
  onCancel,
}) {
  const router = useRouter();
  const editing = mode === 'edit';
  const [form, setForm] = useState(() =>
    editing && template
      ? notificationTemplateToFormValues(template)
      : createInitialForm(initialValues)
  );
  const [errors, setErrors] = useState({});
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

    const validation = editing
      ? validateNotificationTemplateUpdate({
          subject: form.subject,
          text: form.text,
          html: form.html,
          variables: form.variables,
        })
      : validateNotificationTemplateForm(form);

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError(
        Object.values(validation.errors)[0] ||
          'Check the notification template details.'
      );
      return;
    }

    setSaving(true);
    setErrors({});
    setFormError('');

    try {
      const payload = await adminRequest(
        editing
          ? `/api/admin/notification-templates/${encodeURIComponent(
              template?.id || ''
            )}`
          : '/api/admin/notification-templates',
        {
          method: editing ? 'PATCH' : 'POST',
          body: validation.value,
        }
      );

      if (
        !payload?.template ||
        typeof payload.template !== 'object' ||
        Array.isArray(payload.template)
      ) {
        throw new Error(
          'The API returned an unexpected notification template response.'
        );
      }

      setSaving(false);
      onSaved?.(normalizeNotificationTemplate(payload.template), mode);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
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
        notificationTemplateErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not save that notification template. Please try again.'
        )
      );
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="admin-panel p-5 sm:p-6"
      noValidate
      aria-labelledby="notification-template-form-heading"
    >
      <div>
        <p className="admin-eyebrow">
          {editing ? 'Edit draft' : 'New notification template'}
        </p>
        <h2
          id="notification-template-form-heading"
          className="mt-1 text-lg font-semibold"
        >
          {editing
            ? `Edit draft · version ${template?.version ?? ''}`
            : 'Create a template draft'}
        </h2>
        <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
          {editing
            ? 'Only drafts can be edited. Saving updates this version in place; published and archived versions stay unchanged.'
            : 'Creating a draft for an existing key, channel and locale automatically takes the next version number. Drafts are not sent until published.'}
        </p>
      </div>

      {formError ? (
        <InlineMessage tone="error" className="mt-4">
          {formError}
        </InlineMessage>
      ) : null}

      <div className="mt-5 grid max-w-[880px] gap-5 md:grid-cols-2">
        {!editing ? (
          <>
            <FormField
              id="notification-template-key"
              label="Template key"
              error={errors.key}
              required
              hint="Exact identifier used by the API, for example booking.confirmation. 1–120 letters, numbers, dots, underscores or hyphens."
            >
              {({ id, describedBy, invalid, required }) => (
                <input
                  id={id}
                  name="key"
                  type="text"
                  autoComplete="off"
                  required={required}
                  value={form.key}
                  onChange={(event) => updateField('key', event.target.value)}
                  className="admin-field font-mono"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="notification-template-channel"
              label="Channel"
              error={errors.channel}
              required
              hint="Email templates need a subject before they can be published."
            >
              {({ id, describedBy, invalid, required }) => (
                <select
                  id={id}
                  name="channel"
                  required={required}
                  value={form.channel}
                  onChange={(event) =>
                    updateField('channel', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  {NOTIFICATION_TEMPLATE_CHANNELS.map((channel) => (
                    <option key={channel} value={channel}>
                      {NOTIFICATION_TEMPLATE_CHANNEL_LABELS[channel]}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="notification-template-locale"
              label="Locale"
              error={errors.locale}
              required
              hint="A 2–3 letter language code with an optional region, such as en, sn or pt-BR."
            >
              {({ id, describedBy, invalid, required }) => (
                <input
                  id={id}
                  name="locale"
                  type="text"
                  autoComplete="off"
                  required={required}
                  value={form.locale}
                  onChange={(event) => updateField('locale', event.target.value)}
                  className="admin-field font-mono"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </>
        ) : null}

        <FormField
          id="notification-template-subject"
          label="Subject"
          error={errors.subject}
          optional
          hint={`${form.subject.length}/${NOTIFICATION_TEMPLATE_SUBJECT_MAX_LENGTH} characters. Required before an email template can be published.`}
          className={editing ? 'md:col-span-2' : ''}
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="subject"
              type="text"
              value={form.subject}
              maxLength={NOTIFICATION_TEMPLATE_SUBJECT_MAX_LENGTH}
              onChange={(event) => updateField('subject', event.target.value)}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="notification-template-text"
          label="Text body"
          error={errors.text}
          required
          hint={`${form.text.length.toLocaleString(
            'en-US'
          )}/${NOTIFICATION_TEMPLATE_TEXT_MAX_LENGTH.toLocaleString(
            'en-US'
          )} characters. The plain-text body, also used for SMS and WhatsApp.`}
          className="md:col-span-2"
        >
          {({ id, describedBy, invalid, required }) => (
            <textarea
              id={id}
              name="text"
              rows={8}
              required={required}
              value={form.text}
              onChange={(event) => updateField('text', event.target.value)}
              className="admin-field font-mono text-[13px]"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="notification-template-html"
          label="HTML body"
          error={errors.html}
          optional
          hint={`${form.html.length.toLocaleString(
            'en-US'
          )}/${NOTIFICATION_TEMPLATE_HTML_MAX_LENGTH.toLocaleString(
            'en-US'
          )} characters. Rendered in a sandboxed preview; omitted for SMS and WhatsApp.`}
          className="md:col-span-2"
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              name="html"
              rows={8}
              value={form.html}
              onChange={(event) => updateField('html', event.target.value)}
              className="admin-field font-mono text-[13px]"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="notification-template-variables"
          label="Variables"
          error={errors.variables}
          optional
          hint="Comma-separated variable names, for example customerName, booking.reference. Use letters, numbers, underscores and dots; duplicates are not allowed."
          className="md:col-span-2"
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="variables"
              type="text"
              autoComplete="off"
              value={form.variables}
              onChange={(event) => updateField('variables', event.target.value)}
              className="admin-field font-mono"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="submit" loading={saving}>
          {editing ? 'Save draft' : 'Create draft'}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
