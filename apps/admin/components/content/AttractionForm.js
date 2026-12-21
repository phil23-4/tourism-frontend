import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import ContentImageField from './ContentImageField';
import ContentLibraryPicker from './ContentLibraryPicker';
import { adminRequest } from '../../lib/admin-client';
import {
  CONTENT_UPLOAD_MAX_BYTES,
  galleryUrls,
  imageFilesError,
  imageUrl,
  relationId,
  relationName,
  totalFilesBytes,
  validateAttractionForm,
} from '../../lib/content';
import { useAdminCan } from '../AdminPermissionContext';
import {
  attachContentLibraryAssets,
  contentAttachWarning,
} from '../../lib/content-media';

function initialState(attraction) {
  const coordinates = attraction?.location?.coordinates || [];

  return {
    attractionName: attraction?.attractionName || '',
    altName: attraction?.altName || '',
    category: attraction?.category || '',
    summary: attraction?.summary || '',
    description: attraction?.description || '',
    openingHours: attraction?.openingHours || '',
    slogan: attraction?.slogan || '',
    destination: relationId(attraction?.destination) || '',
    latitude: coordinates.length === 2 ? String(coordinates[1]) : '',
    longitude: coordinates.length === 2 ? String(coordinates[0]) : '',
    isAccessibleForFree: Boolean(attraction?.isAccessibleForFree),
    publicAccess:
      attraction?.publicAccess === undefined
        ? true
        : Boolean(attraction.publicAccess),
  };
}

function initialSpots(attraction) {
  const spots = Array.isArray(attraction?.highlightSpots)
    ? attraction.highlightSpots
    : [];

  return spots.map((spot, index) => {
    const coordinates = spot?.coordinates || [];

    return {
      key: `spot-${index}`,
      name: spot?.name || '',
      latitude: coordinates.length === 2 ? String(coordinates[1]) : '',
      longitude: coordinates.length === 2 ? String(coordinates[0]) : '',
      description: spot?.description || '',
      file: null,
      existingImageUrl: spot?.image?.[0]?.url || '',
    };
  });
}

export default function AttractionForm({
  attraction = null,
  onSaved,
  onCancel,
}) {
  const router = useRouter();
  const canManageMedia = useAdminCan(['media.manage']);
  const canReadMedia = useAdminCan(['media.read']);
  const canUseMediaLibrary = canManageMedia && canReadMedia;
  const nextSpotKey = useRef(0);
  const [form, setForm] = useState(() => initialState(attraction));
  const [spots, setSpots] = useState(() => initialSpots(attraction));
  const [mainImageFiles, setMainImageFiles] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [mainLibraryAssets, setMainLibraryAssets] = useState([]);
  const [galleryLibraryAssets, setGalleryLibraryAssets] = useState([]);
  const [destinationOptions, setDestinationOptions] = useState([]);
  const [destinationLoading, setDestinationLoading] = useState(true);
  const [destinationError, setDestinationError] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(attraction?.id);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadDestinations() {
      setDestinationLoading(true);
      setDestinationError('');

      try {
        const payload = await adminRequest(
          '/api/admin/destinations?limit=100&sortBy=name:asc',
          { signal: controller.signal }
        );

        if (!active) return;

        setDestinationOptions(
          Array.isArray(payload?.destinations) ? payload.destinations : []
        );
      } catch (error) {
        if (!active || error?.name === 'AbortError') return;

        if (error?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setDestinationError(
          error?.message ||
            'We could not load destination options. Please try again.'
        );
      } finally {
        if (active) setDestinationLoading(false);
      }
    }

    loadDestinations();

    return () => {
      active = false;
      controller.abort();
    };
  }, [router]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateSpot = (key, field, value) => {
    setSpots((current) =>
      current.map((spot) =>
        spot.key === key ? { ...spot, [field]: value } : spot
      )
    );
  };

  const addSpot = () => {
    if (spots.length >= 5) return;

    nextSpotKey.current += 1;
    setSpots((current) => [
      ...current,
      {
        key: `new-${nextSpotKey.current}`,
        name: '',
        latitude: '',
        longitude: '',
        description: '',
        file: null,
        existingImageUrl: '',
      },
    ]);
  };

  const removeSpot = (key) => {
    setSpots((current) => current.filter((spot) => spot.key !== key));
  };

  const currentDestinationId = relationId(attraction?.destination);
  const currentDestinationName = relationName(attraction?.destination);
  const options = [...destinationOptions];

  if (
    currentDestinationId &&
    !options.some((option) => option.id === currentDestinationId)
  ) {
    options.unshift({
      id: currentDestinationId,
      name: currentDestinationName || 'Current destination',
    });
  }

  const handleMainFilesChange = (files) => {
    setMainImageFiles(files);
    if (files.length) setMainLibraryAssets([]);
  };

  const handleMainLibraryChange = (assets) => {
    setMainLibraryAssets(assets);
    if (assets.length) setMainImageFiles([]);
  };

  const handleGalleryFilesChange = (files) => {
    setGalleryFiles(files);
    setGalleryLibraryAssets((current) =>
      current.slice(0, Math.max(0, 3 - files.length))
    );
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validateAttractionForm(
      { ...form, highlightSpots: spots },
      { original: attraction }
    );
    const nextErrors = { ...validation.errors };
    const mainError = imageFilesError(mainImageFiles, {
      maxCount: 1,
      label: 'main image',
    });
    const galleryError = imageFilesError(galleryFiles, {
      maxCount: 3,
      label: 'gallery image',
    });
    const selectedSpotFiles = spots
      .map((spot) => spot.file)
      .filter(Boolean);

    if (mainError) nextErrors.mainImage = mainError;
    if (galleryError) nextErrors.images = galleryError;

    if (
      selectedSpotFiles.length > 0 &&
      selectedSpotFiles.length !== spots.length
    ) {
      nextErrors.highlightImages =
        'Choose one image for every highlight spot, or leave all images empty.';
    } else {
      const spotFileError = imageFilesError(selectedSpotFiles, {
        maxCount: 5,
        label: 'highlight image',
      });
      if (spotFileError) nextErrors.highlightImages = spotFileError;
    }

    const totalBytes =
      totalFilesBytes(mainImageFiles) +
      totalFilesBytes(galleryFiles) +
      totalFilesBytes(selectedSpotFiles);

    if (totalBytes > CONTENT_UPLOAD_MAX_BYTES) {
      setErrors(nextErrors);
      setFormError('The combined upload must stay under 4 MB.');
      return;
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

    formData.append('attractionName', value.attractionName);
    if (value.altName) formData.append('altName', value.altName);
    if (value.category) formData.append('category', value.category);
    if (value.summary) formData.append('summary', value.summary);
    if (value.description) formData.append('description', value.description);
    formData.append('destination', value.destination);
    if (value.openingHours) {
      formData.append('openingHours', value.openingHours);
    }
    if (value.slogan) formData.append('slogan', value.slogan);
    formData.append(
      'isAccessibleForFree',
      String(value.isAccessibleForFree)
    );
    formData.append('publicAccess', String(value.publicAccess));
    formData.append(
      'location',
      JSON.stringify({
        type: 'Point',
        coordinates: [value.longitude, value.latitude],
      })
    );
    formData.append('highlightSpots', JSON.stringify(value.highlightSpots));

    if (mainImageFiles[0]) {
      formData.append(
        'mainImage',
        mainImageFiles[0],
        mainImageFiles[0].name
      );
    }
    for (const file of galleryFiles) {
      formData.append('images', file, file.name);
    }
    for (const spot of spots) {
      if (spot.file) {
        formData.append('highlightImages', spot.file, spot.file.name);
      }
    }

    try {
      const payload = await adminRequest(
        isEdit
          ? `/api/admin/attractions/${encodeURIComponent(attraction.id)}`
          : '/api/admin/attractions',
        {
          method: isEdit ? 'PATCH' : 'POST',
          body: formData,
        }
      );

      if (!payload?.attraction) {
        throw new Error(
          'The API returned an unexpected attraction response.'
        );
      }

      const savedSpots = Array.isArray(payload.attraction.highlightSpots)
        ? payload.attraction.highlightSpots
        : [];

      let savedAttraction = payload.attraction;
      let mediaWarning = '';

      if (
        canUseMediaLibrary &&
        (mainLibraryAssets.length || galleryLibraryAssets.length)
      ) {
        const attachResult = await attachContentLibraryAssets(adminRequest, {
          resourceType: 'attraction',
          resourceId: savedAttraction.id,
          mainImageAssets: mainLibraryAssets,
          galleryAssets: galleryLibraryAssets,
        });

        if (attachResult.failures.length) {
          mediaWarning = contentAttachWarning(attachResult, 'attraction');
        }

        if (attachResult.attempted) {
          try {
            const refreshed = await adminRequest(
              `/api/admin/attractions/${encodeURIComponent(savedAttraction.id)}`
            );
            if (refreshed?.attraction) {
              savedAttraction = refreshed.attraction;
            }
          } catch (refreshError) {
            if (refreshError?.status === 401) throw refreshError;
          }
        }
      }

      setMainImageFiles([]);
      setGalleryFiles([]);
      setMainLibraryAssets([]);
      setGalleryLibraryAssets([]);
      setSpots((current) =>
        current.map((spot, index) => ({
          ...spot,
          file: null,
          existingImageUrl:
            savedSpots[index]?.image?.[0]?.url || spot.existingImageUrl,
        }))
      );
      if (mediaWarning) setFormError(mediaWarning);
      onSaved?.(savedAttraction, mediaWarning ? { mediaWarning } : undefined);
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
            'We could not save that attraction. Please try again.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {formError ? <InlineMessage tone="error">{formError}</InlineMessage> : null}

      <section className="admin-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Attraction details</h2>
        <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
          The slug is generated from the attraction name when it is saved.
        </p>

        <div className="mt-5 space-y-5">
          <FormField
            id="attraction-name"
            label="Name"
            error={errors.attractionName}
            hint="The public attraction title."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                value={form.attractionName}
                onChange={(event) =>
                  updateField('attractionName', event.target.value)
                }
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="attraction-alt-name"
              label="Alternative name"
              optional
              error={errors.altName}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={form.altName}
                  onChange={(event) =>
                    updateField('altName', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="attraction-category"
              label="Category"
              optional
              error={errors.category}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={form.category}
                  onChange={(event) =>
                    updateField('category', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>

          <FormField
            id="attraction-destination"
            label="Destination"
            error={errors.destination}
            hint={
              destinationLoading
                ? 'Loading destinations…'
                : 'Choose the destination that includes this attraction.'
            }
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={form.destination}
                onChange={(event) =>
                  updateField('destination', event.target.value)
                }
                className="admin-field"
                disabled={destinationLoading}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              >
                <option value="">Choose a destination</option>
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name || option.id}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          {destinationError ? (
            <InlineMessage tone="error">{destinationError}</InlineMessage>
          ) : null}

          <FormField
            id="attraction-summary"
            label="Summary"
            optional
            error={errors.summary}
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
            id="attraction-description"
            label="Description"
            optional
            error={errors.description}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="attraction-opening-hours"
              label="Opening hours"
              optional
              error={errors.openingHours}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={form.openingHours}
                  onChange={(event) =>
                    updateField('openingHours', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="attraction-slogan"
              label="Slogan"
              optional
              error={errors.slogan}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={form.slogan}
                  onChange={(event) =>
                    updateField('slogan', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-line-soft bg-surface-raised p-4 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={form.publicAccess}
                onChange={(event) =>
                  updateField('publicAccess', event.target.checked)
                }
                className="mt-0.5 h-5 w-5 rounded border-field text-accent focus:ring-accent"
              />
              <span>
                <span className="block font-medium text-ink">
                  Public access
                </span>
                <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-muted">
                  Shown as accessible to the public.
                </span>
              </span>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-line-soft bg-surface-raised p-4 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={form.isAccessibleForFree}
                onChange={(event) =>
                  updateField('isAccessibleForFree', event.target.checked)
                }
                className="mt-0.5 h-5 w-5 rounded border-field text-accent focus:ring-accent"
              />
              <span>
                <span className="block font-medium text-ink">
                  Free entry
                </span>
                <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-muted">
                  There is no entry fee for visitors.
                </span>
              </span>
            </label>
          </div>
        </div>
      </section>

      <section className="admin-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Location</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <FormField
            id="attraction-latitude"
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
            id="attraction-longitude"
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
      </section>

      <section className="admin-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Highlight spots</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Add up to 5 spots with their own coordinates and optional image.
              Existing highlight images are kept only when the spot count and
              order stay unchanged and no new images are uploaded.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={spots.length >= 5}
            onClick={addSpot}
          >
            Add highlight spot
          </Button>
        </div>

        {errors.highlightSpots ? (
          <p role="alert" className="mt-3 text-[13px] leading-[18px] text-danger">
            {errors.highlightSpots}
          </p>
        ) : null}
        {errors.highlightImages ? (
          <p role="alert" className="mt-3 text-[13px] leading-[18px] text-danger">
            {errors.highlightImages}
          </p>
        ) : null}

        {spots.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">
            No highlight spots yet.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {spots.map((spot, index) => (
              <div
                key={spot.key}
                className="rounded-2xl border border-line-soft bg-surface-raised p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-ink">
                    Highlight spot {index + 1}
                  </p>
                  <Button
                    type="button"
                    variant="danger-subtle"
                    size="sm"
                    onClick={() => removeSpot(spot.key)}
                  >
                    Remove
                  </Button>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <FormField
                    id={`spot-name-${spot.key}`}
                    label="Name"
                    optional
                  >
                    {({ id }) => (
                      <input
                        id={id}
                        type="text"
                        value={spot.name}
                        onChange={(event) =>
                          updateSpot(spot.key, 'name', event.target.value)
                        }
                        className="admin-field"
                      />
                    )}
                  </FormField>
                  <FormField
                    id={`spot-description-${spot.key}`}
                    label="Description"
                    optional
                  >
                    {({ id }) => (
                      <input
                        id={id}
                        type="text"
                        value={spot.description}
                        onChange={(event) =>
                          updateSpot(
                            spot.key,
                            'description',
                            event.target.value
                          )
                        }
                        className="admin-field"
                      />
                    )}
                  </FormField>
                  <FormField id={`spot-latitude-${spot.key}`} label="Latitude">
                    {({ id }) => (
                      <input
                        id={id}
                        type="number"
                        step="any"
                        value={spot.latitude}
                        onChange={(event) =>
                          updateSpot(spot.key, 'latitude', event.target.value)
                        }
                        className="admin-field"
                      />
                    )}
                  </FormField>
                  <FormField id={`spot-longitude-${spot.key}`} label="Longitude">
                    {({ id }) => (
                      <input
                        id={id}
                        type="number"
                        step="any"
                        value={spot.longitude}
                        onChange={(event) =>
                          updateSpot(spot.key, 'longitude', event.target.value)
                        }
                        className="admin-field"
                      />
                    )}
                  </FormField>
                </div>

                <div className="mt-4">
                  <ContentImageField
                    id={`spot-image-${spot.key}`}
                    label="Highlight image"
                    optional
                    hint="Choose one image per highlight spot, or leave all highlight images empty."
                    files={spot.file ? [spot.file] : []}
                    onFilesChange={(files) =>
                      updateSpot(spot.key, 'file', files[0] || null)
                    }
                    existingUrls={
                      spot.existingImageUrl ? [spot.existingImageUrl] : []
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="admin-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Images</h2>
        <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
          Uploading a replacement image replaces the existing image. The
          combined upload must stay under 4 MB.
        </p>
        <div className="mt-5 space-y-5">
          <ContentImageField
            id="attraction-main-image"
            label="Main image"
            hint="JPEG, PNG, GIF or WebP."
            error={errors.mainImage}
            files={mainImageFiles}
            onFilesChange={handleMainFilesChange}
            existingUrls={
              imageUrl(attraction?.mainImage)
                ? [imageUrl(attraction?.mainImage)]
                : []
            }
          />
          {canUseMediaLibrary ? (
            <ContentLibraryPicker
              id="attraction-main-library"
              multiple={false}
              max={1}
              selected={mainLibraryAssets}
              onChange={handleMainLibraryChange}
              hint="Choose an existing library image instead of uploading a new file. Choosing one replaces the selected upload."
            />
          ) : null}

          <ContentImageField
            id="attraction-gallery-images"
            label="Gallery images"
            hint="Up to 3 images."
            error={errors.images}
            multiple
            files={galleryFiles}
            onFilesChange={handleGalleryFilesChange}
            existingUrls={galleryUrls(attraction?.images)}
          />
          {canUseMediaLibrary ? (
            <ContentLibraryPicker
              id="attraction-gallery-library"
              multiple
              max={Math.max(1, 3 - galleryFiles.length)}
              selected={galleryLibraryAssets}
              onChange={setGalleryLibraryAssets}
              disabled={galleryFiles.length >= 3}
              hint="Library images are added to the gallery after you save."
            />
          ) : null}
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            onCancel ? onCancel() : router.push('/content/attractions')
          }
        >
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? 'Save changes' : 'Create attraction'}
        </Button>
      </div>
    </form>
  );
}
