import { useEffect, useState } from 'react';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  MEDIA_ALT_TEXT_MAX_LENGTH,
  MEDIA_TAG_MAX_COUNT,
  MEDIA_TAG_MAX_LENGTH,
  normalizeMediaAltText,
  parseMediaTags,
  validateMediaUpdateInput,
} from '../../lib/media';

export default function MediaEditForm({ asset, onSaved, onUnauthorized }) {
  const [altText, setAltText] = useState(asset?.altText || '');
  const [tags, setTags] = useState((asset?.tags || []).join(', '));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAltText(asset?.altText || '');
    setTags((asset?.tags || []).join(', '));
  }, [asset?.id, asset?.altText, asset?.tags]);

  const submit = async (event) => {
    event.preventDefault();
    if (!asset?.id || saving) return;

    setError('');
    const validation = validateMediaUpdateInput({
      altText: normalizeMediaAltText(altText),
      tags: parseMediaTags(tags),
    });

    setErrors(validation.errors);
    if (!validation.valid) return;

    setSaving(true);

    try {
      const payload = await adminRequest(
        `/api/admin/media/${encodeURIComponent(asset.id)}`,
        { method: 'PATCH', body: validation.value }
      );
      onSaved?.(payload?.asset);
    } catch (requestError) {
      if (requestError?.status === 401) {
        await onUnauthorized?.();
        return;
      }

      setError(
        requestError?.message ||
          'We could not update this asset. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-line-soft p-4"
      aria-label="Edit alt text and tags"
    >
      <h3 className="text-base font-semibold">Alt text and tags</h3>

      {error ? (
        <InlineMessage tone="error" className="mt-3">
          {error}
        </InlineMessage>
      ) : null}

      <div className="mt-4 space-y-4">
        <FormField
          id="media-detail-alt"
          label="Alt text"
          optional
          error={errors.altText}
          hint="Leave blank to clear the alt text."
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

        <FormField
          id="media-detail-tags"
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
      </div>

      <Button type="submit" size="sm" className="mt-4" loading={saving}>
        Save changes
      </Button>
    </form>
  );
}
