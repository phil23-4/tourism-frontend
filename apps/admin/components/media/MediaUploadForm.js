import { useRef, useState } from 'react';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  MEDIA_ALT_TEXT_MAX_LENGTH,
  MEDIA_IMAGE_TYPES,
  MEDIA_IMAGE_TYPE_LABEL,
  MEDIA_TAG_MAX_COUNT,
  MEDIA_TAG_MAX_LENGTH,
  MEDIA_UPLOAD_MAX_BYTES,
  validateMediaAltText,
  validateMediaTags,
} from '../../lib/media';

const MAX_MB = Math.round(MEDIA_UPLOAD_MAX_BYTES / 1024 / 1024);

export default function MediaUploadForm({ onUploaded, onUnauthorized }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [altText, setAltText] = useState('');
  const [tags, setTags] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};

    if (!file) {
      nextErrors.file = 'Choose an image file to upload';
    } else if (!MEDIA_IMAGE_TYPES.includes(file.type)) {
      nextErrors.file = `Choose a ${MEDIA_IMAGE_TYPE_LABEL} image`;
    } else if (file.size > MEDIA_UPLOAD_MAX_BYTES) {
      nextErrors.file = `Choose an image no larger than ${MAX_MB} MB`;
    }

    const alt = validateMediaAltText(altText);
    if (!alt.valid) Object.assign(nextErrors, alt.errors);

    const tagValidation = validateMediaTags(tags);
    if (!tagValidation.valid) Object.assign(nextErrors, tagValidation.errors);

    return nextErrors;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setError('');
    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const body = new FormData();
      body.append('file', file, file.name || 'image');
      if (altText.trim()) body.append('altText', altText.trim());
      body.append('tags', tags.trim());

      const payload = await adminRequest('/api/admin/media', {
        method: 'POST',
        body,
      });

      setFile(null);
      setAltText('');
      setTags('');
      setErrors({});
      if (fileInputRef.current) fileInputRef.current.value = '';
      onUploaded?.(payload?.asset);
    } catch (requestError) {
      if (requestError?.status === 401) {
        await onUnauthorized?.();
        return;
      }

      setError(
        requestError?.message ||
          'We could not upload that image. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="media-upload-heading"
    >
      <h2 id="media-upload-heading" className="text-lg font-semibold">
        Upload an image
      </h2>
      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
        Images are stored in the tourism/media folder and start as orphaned
        until they are attached to a record.
      </p>

      {error ? (
        <InlineMessage tone="error" className="mt-4">
          {error}
        </InlineMessage>
      ) : null}

      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <FormField
            id="media-upload-file"
            label="Image file"
            required
            error={errors.file}
            hint={`${MEDIA_IMAGE_TYPE_LABEL} up to ${MAX_MB} MB.`}
          >
            {({ id, describedBy, invalid }) => (
              <input
                ref={fileInputRef}
                id={id}
                type="file"
                accept={MEDIA_IMAGE_TYPES.join(',')}
                onChange={(event) => {
                  const selected = event.target.files?.[0] || null;
                  setFile(selected);
                  if (selected) {
                    setErrors((current) => ({
                      ...current,
                      file: undefined,
                    }));
                  }
                }}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                className="block w-full cursor-pointer rounded-xl border border-field bg-paper text-sm text-ink-soft file:mr-3 file:rounded-full file:border-0 file:bg-surface-muted file:px-4 file:py-2 file:text-[13px] file:font-medium file:text-ink hover:file:bg-surface-hover"
              />
            )}
          </FormField>

          <FormField
            id="media-upload-alt"
            label="Alt text"
            optional
            error={errors.altText}
            hint="Describe the image for screen readers."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                value={altText}
                onChange={(event) => setAltText(event.target.value)}
                maxLength={MEDIA_ALT_TEXT_MAX_LENGTH}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>

        <FormField
          id="media-upload-tags"
          label="Tags"
          optional
          error={errors.tags}
          hint={`Separate tags with commas. Up to ${MEDIA_TAG_MAX_COUNT} tags, each up to ${MEDIA_TAG_MAX_LENGTH} characters.`}
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="text"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="safari, wildlife, hero"
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <Button type="submit" loading={submitting}>
          Upload image
        </Button>
      </form>
    </section>
  );
}
