import { useState } from 'react';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  MEDIA_RESOURCE_LABELS,
  MEDIA_RESOURCE_TYPES,
  mediaFieldLabel,
  mediaResourceFields,
  mediaResourceTypeLabel,
  validateMediaAttachInput,
} from '../../lib/media';

export default function MediaAttachForm({
  assetId,
  onAttached,
  onUnauthorized,
}) {
  const [resourceType, setResourceType] = useState('');
  const [field, setField] = useState('');
  const [resourceId, setResourceId] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fields = mediaResourceFields(resourceType);

  const changeResourceType = (event) => {
    const nextType = event.target.value;
    const nextFields = mediaResourceFields(nextType);
    setResourceType(nextType);
    setField(nextFields.length === 1 ? nextFields[0] : '');
    setErrors((current) => ({
      ...current,
      resourceType: undefined,
      field: undefined,
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!assetId || submitting) return;

    setError('');
    const validation = validateMediaAttachInput({
      resourceType,
      resourceId,
      field,
    });

    setErrors(validation.errors);
    if (!validation.valid) return;

    setSubmitting(true);

    try {
      const payload = await adminRequest(
        `/api/admin/media/${encodeURIComponent(assetId)}/attach`,
        { method: 'POST', body: validation.value }
      );
      setResourceId('');
      onAttached?.(payload?.asset, payload?.reference);
    } catch (requestError) {
      if (requestError?.status === 401) {
        await onUnauthorized?.();
        return;
      }

      setError(
        requestError?.message ||
          'We could not attach this asset. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-line-soft p-4"
      aria-label="Attach this asset to a record"
    >
      <h3 className="text-base font-semibold">Attach to a record</h3>

      {error ? (
        <InlineMessage tone="error" className="mt-3">
          {error}
        </InlineMessage>
      ) : null}

      <div className="mt-4 space-y-4">
        <FormField
          id="media-attach-resource-type"
          label="Resource type"
          required
          error={errors.resourceType}
        >
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              value={resourceType}
              onChange={changeResourceType}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            >
              <option value="">Choose a resource type</option>
              {MEDIA_RESOURCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {MEDIA_RESOURCE_LABELS[type]}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="media-attach-field"
          label="Field"
          required
          error={errors.field}
          hint={
            field === 'images'
              ? 'Adds the image to the gallery.'
              : field
                ? 'Attaching replaces the image currently stored in this field.'
                : 'Choose the resource type first.'
          }
        >
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              value={field}
              onChange={(event) => setField(event.target.value)}
              disabled={fields.length === 0}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            >
              <option value="">Choose a field</option>
              {fields.map((name) => (
                <option key={name} value={name}>
                  {mediaFieldLabel(name)}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="media-attach-resource-id"
          label="Resource id"
          required
          error={errors.resourceId}
          hint={
            resourceType
              ? `The 24-character id of the ${mediaResourceTypeLabel(resourceType).toLowerCase()}.`
              : 'Paste the 24-character Mongo id of the record.'
          }
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="text"
              value={resourceId}
              onChange={(event) => setResourceId(event.target.value)}
              maxLength={24}
              placeholder="64f1c2a9b7e4d3a2c1b0a9f8"
              className="admin-field font-mono"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              autoComplete="off"
              spellCheck={false}
            />
          )}
        </FormField>
      </div>

      <Button type="submit" size="sm" className="mt-4" loading={submitting}>
        Attach asset
      </Button>
    </form>
  );
}
