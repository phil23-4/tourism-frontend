import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import ContentImageField from './ContentImageField';
import { adminRequest } from '../../lib/admin-client';
import {
  CONTENT_UPLOAD_MAX_BYTES,
  imageFilesError,
  imageUrl,
  totalFilesBytes,
  validateDestinationForm,
} from '../../lib/content';

function initialState(destination) {
  const coordinates = destination?.location?.coordinates || [];

  return {
    name: destination?.name || '',
    summary: destination?.summary || '',
    description: destination?.description || '',
    keywords: Array.isArray(destination?.keywords)
      ? destination.keywords.join(', ')
      : '',
    latitude: coordinates.length === 2 ? String(coordinates[1]) : '',
    longitude: coordinates.length === 2 ? String(coordinates[0]) : '',
  };
}

export default function DestinationForm({
  destination = null,
  onSaved,
  onCancel,
}) {
  const router = useRouter();
  const [form, setForm] = useState(() => initialState(destination));
  const [coverFiles, setCoverFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(destination?.id);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validateDestinationForm(form, {
      original: destination,
    });
    const nextErrors = { ...validation.errors };
    const coverError = imageFilesError(coverFiles, {
      maxCount: 1,
      label: 'cover image',
    });

    if (coverError) nextErrors.cover = coverError;

    if (totalFilesBytes(coverFiles) > CONTENT_UPLOAD_MAX_BYTES) {
      nextErrors.cover = 'The combined upload must stay under 4 MB.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError('');
      return;
    }

    setSaving(true);
    setErrors({});
    setFormError('');

    const { value } = validation;
    const formData = new FormData();

    formData.append('name', value.name);
    formData.append('summary', value.summary);
    if (value.description) formData.append('description', value.description);
    formData.append('keywords', JSON.stringify(value.keywords));
    formData.append(
      'location',
      JSON.stringify({
        type: 'Point',
        coordinates: [value.longitude, value.latitude],
      })
    );
    if (coverFiles[0]) {
      formData.append('cover', coverFiles[0], coverFiles[0].name);
    }

    try {
      const payload = await adminRequest(
        isEdit
          ? `/api/admin/destinations/${encodeURIComponent(destination.id)}`
          : '/api/admin/destinations',
        {
          method: isEdit ? 'PATCH' : 'POST',
          body: formData,
        }
      );

      if (!payload?.destination) {
        throw new Error(
          'The API returned an unexpected destination response.'
        );
      }

      setCoverFiles([]);
      onSaved?.(payload.destination);
    } catch (error) {
      if (error?.status === 401) {
        await router.replace('/signin');
        return;
      }

      if (error?.errors && typeof error.errors === 'object') {
        setErrors(error.errors);
      } else {
        setFormError(
          error?.message ||
            'We could not save that destination. Please try again.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const existingCover = imageUrl(destination?.cover);

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {formError ? <InlineMessage tone="error">{formError}</InlineMessage> : null}

      <section className="admin-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Destination details</h2>
        <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
          The slug is generated from the name when the destination is saved.
        </p>

        <div className="mt-5 space-y-5">
          <FormField
            id="destination-name"
            label="Name"
            error={errors.name}
            hint="The public destination title."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="destination-summary"
            label="Summary"
            error={errors.summary}
            hint="A short editorial summary shown in destination cards."
          >
            {({ id, describedBy, invalid }) => (
              <textarea
                id={id}
                rows={2}
                value={form.summary}
                onChange={(event) =>
                  updateField('summary', event.target.value)
                }
                className="admin-field h-auto min-h-[80px] resize-y py-3"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="destination-description"
            label="Description"
            optional
            error={errors.description}
            hint="Longer destination copy shown on the public page."
          >
            {({ id, describedBy, invalid }) => (
              <textarea
                id={id}
                rows={5}
                value={form.description}
                onChange={(event) =>
                  updateField('description', event.target.value)
                }
                className="admin-field h-auto min-h-[112px] resize-y py-3"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="destination-keywords"
            label="Keywords"
            optional
            error={errors.keywords}
            hint="Comma-separated keywords used for destination discovery."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                value={form.keywords}
                onChange={(event) =>
                  updateField('keywords', event.target.value)
                }
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="destination-latitude"
              label="Latitude"
              error={errors.latitude}
              hint="Between -90 and 90."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={(event) =>
                    updateField('latitude', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="destination-longitude"
              label="Longitude"
              error={errors.longitude}
              hint="Between -180 and 180."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={(event) =>
                    updateField('longitude', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>

          <ContentImageField
            id="destination-cover"
            label="Cover image"
            hint="JPEG, PNG, GIF or WebP. The combined upload must stay under 4 MB."
            error={errors.cover}
            files={coverFiles}
            onFilesChange={setCoverFiles}
            existingUrls={existingCover ? [existingCover] : []}
          />
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="secondary"
          onClick={() => (onCancel ? onCancel() : router.push('/content/destinations'))}
        >
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? 'Save changes' : 'Create destination'}
        </Button>
      </div>
    </form>
  );
}
