import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import ContentImageField from './ContentImageField';
import ContentLibraryPicker from './ContentLibraryPicker';
import GuidePicker from './GuidePicker';
import { adminRequest } from '../../lib/admin-client';
import {
  CONTENT_UPLOAD_MAX_BYTES,
  TOUR_CURRENCIES,
  TOUR_DIFFICULTIES,
  TOUR_DIFFICULTY_LABELS,
  dateInputValue,
  galleryUrls,
  imageFilesError,
  imageUrl,
  relationId,
  relationName,
  totalFilesBytes,
  validateTourForm,
} from '../../lib/content';
import { userDisplayName } from '../../lib/users';
import { useAdminCan } from '../AdminPermissionContext';
import {
  attachContentLibraryAssets,
  contentAttachWarning,
} from '../../lib/content-media';

function initialLocations(tour) {
  const locations = Array.isArray(tour?.locations) ? tour.locations : [];

  if (locations.length === 0) {
    return [
      {
        key: 'loc-0',
        address: '',
        latitude: '',
        longitude: '',
        day: '',
        description: '',
      },
    ];
  }

  return locations.map((location, index) => {
    const coordinates = location?.coordinates || [];

    return {
      key: `loc-${index}`,
      address: location?.address || '',
      latitude: coordinates.length === 2 ? String(coordinates[1]) : '',
      longitude: coordinates.length === 2 ? String(coordinates[0]) : '',
      day:
        location?.day === undefined || location?.day === null
          ? ''
          : String(location.day),
      description: location?.description || '',
    };
  });
}

function initialState(tour) {
  const dates = Array.isArray(tour?.startDates)
    ? tour.startDates.map((date) => dateInputValue(date)).filter(Boolean)
    : [];

  return {
    name: tour?.name || '',
    attraction: relationId(tour?.attraction) || '',
    category: tour?.category || '',
    duration:
      tour?.duration !== undefined && tour?.duration !== null
        ? String(tour.duration)
        : '',
    maxGroupSize:
      tour?.maxGroupSize !== undefined && tour?.maxGroupSize !== null
        ? String(tour.maxGroupSize)
        : '',
    difficulty: tour?.difficulty || 'easy',
    price:
      tour?.price !== undefined && tour?.price !== null
        ? String(tour.price)
        : '',
    priceDiscount:
      tour?.priceDiscount !== undefined && tour?.priceDiscount !== null
        ? String(tour.priceDiscount)
        : '',
    currency: tour?.currency || 'USD',
    summary: tour?.summary || '',
    description: tour?.description || '',
    guides: Array.isArray(tour?.guides)
      ? tour.guides.map((guide) => relationId(guide)).filter(Boolean)
      : [],
  };
}

export default function TourForm({ tour = null, onSaved, onCancel }) {
  const router = useRouter();
  const canManageMedia = useAdminCan(['media.manage']);
  const canReadMedia = useAdminCan(['media.read']);
  const canUseMediaLibrary = canManageMedia && canReadMedia;
  const nextLocationKey = useRef(0);
  const [form, setForm] = useState(() => initialState(tour));
  const [locations, setLocations] = useState(() => initialLocations(tour));
  const [startDates, setStartDates] = useState(() => {
    const dates = Array.isArray(tour?.startDates)
      ? tour.startDates.map((date) => dateInputValue(date)).filter(Boolean)
      : [];
    return dates.length > 0 ? dates : [''];
  });
  const [mainImageFiles, setMainImageFiles] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [mainLibraryAssets, setMainLibraryAssets] = useState([]);
  const [galleryLibraryAssets, setGalleryLibraryAssets] = useState([]);
  const [attractionOptions, setAttractionOptions] = useState([]);
  const [attractionLoading, setAttractionLoading] = useState(true);
  const [attractionError, setAttractionError] = useState('');
  const [guideOptions, setGuideOptions] = useState([]);
  const [guideLoading, setGuideLoading] = useState(true);
  const [guideError, setGuideError] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(tour?.id);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadOptions() {
      setAttractionLoading(true);
      setGuideLoading(true);
      setAttractionError('');
      setGuideError('');

      const [attractionsResult, guidesResult] = await Promise.allSettled([
        adminRequest(
          '/api/admin/attractions?limit=100&sortBy=attractionName:asc',
          { signal: controller.signal }
        ),
        adminRequest('/api/admin/users/guide-options', {
          signal: controller.signal,
        }),
      ]);

      if (!active) return;

      for (const result of [attractionsResult, guidesResult]) {
        if (result.status === 'rejected' && result.reason?.status === 401) {
          await router.replace('/signin');
          return;
        }
      }

      if (attractionsResult.status === 'fulfilled') {
        setAttractionOptions(
          Array.isArray(attractionsResult.value?.attractions)
            ? attractionsResult.value.attractions
            : []
        );
      } else if (attractionsResult.reason?.name !== 'AbortError') {
        setAttractionError(
          attractionsResult.reason?.message ||
            'We could not load attraction options. Please try again.'
        );
      }

      if (guidesResult.status === 'fulfilled') {
        setGuideOptions(
          Array.isArray(guidesResult.value?.guides)
            ? guidesResult.value.guides
            : []
        );
      } else if (guidesResult.reason?.name !== 'AbortError') {
        setGuideError(
          guidesResult.reason?.message ||
            'We could not load guide options. Please try again.'
        );
      }

      setAttractionLoading(false);
      setGuideLoading(false);
    }

    loadOptions();

    return () => {
      active = false;
      controller.abort();
    };
  }, [router]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateLocation = (key, field, value) => {
    setLocations((current) =>
      current.map((location) =>
        location.key === key ? { ...location, [field]: value } : location
      )
    );
  };

  const addLocation = () => {
    nextLocationKey.current += 1;
    setLocations((current) => [
      ...current,
      {
        key: `new-${nextLocationKey.current}`,
        address: '',
        latitude: '',
        longitude: '',
        day: '',
        description: '',
      },
    ]);
  };

  const removeLocation = (key) => {
    setLocations((current) => {
      if (current.length <= 1) return current;
      return current.filter((location) => location.key !== key);
    });
  };

  const updateDate = (index, value) => {
    setStartDates((current) =>
      current.map((date, dateIndex) =>
        dateIndex === index ? value : date
      )
    );
  };

  const addDate = () => {
    setStartDates((current) => [...current, '']);
  };

  const removeDate = (index) => {
    setStartDates((current) => {
      if (current.length <= 1) return current;
      return current.filter((_, dateIndex) => dateIndex !== index);
    });
  };

  const currentAttractionId = relationId(tour?.attraction);
  const currentAttractionName = relationName(tour?.attraction);
  const attractionChoices = [...attractionOptions];

  if (
    currentAttractionId &&
    !attractionChoices.some((option) => option.id === currentAttractionId)
  ) {
    attractionChoices.unshift({
      id: currentAttractionId,
      attractionName:
        currentAttractionName ||
        `Attraction ${currentAttractionId.slice(-6)}`,
    });
  }

  const guideChoices = [...guideOptions];

  for (const guide of Array.isArray(tour?.guides) ? tour.guides : []) {
    const id = relationId(guide);

    if (id && !guideChoices.some((option) => option.id === id)) {
      guideChoices.push({
        id,
        username: guide.username || '',
        role: guide.role || 'guide',
        name: userDisplayName(guide),
      });
    }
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

    const validation = validateTourForm(
      { ...form, startDates, locations },
      { original: tour }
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

    if (mainError) nextErrors.mainImage = mainError;
    if (galleryError) nextErrors.images = galleryError;

    const totalBytes =
      totalFilesBytes(mainImageFiles) + totalFilesBytes(galleryFiles);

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

    formData.append('name', value.name);
    if (value.category) formData.append('category', value.category);
    formData.append('duration', String(value.duration));
    formData.append('maxGroupSize', String(value.maxGroupSize));
    formData.append('difficulty', value.difficulty);
    formData.append('price', String(value.price));
    if (value.priceDiscount !== null && value.priceDiscount !== undefined) {
      formData.append('priceDiscount', String(value.priceDiscount));
    }
    formData.append('currency', value.currency);
    if (value.summary) formData.append('summary', value.summary);
    formData.append('description', value.description);
    formData.append('attraction', value.attraction);
    formData.append('startDates', JSON.stringify(value.startDates));
    formData.append('locations', JSON.stringify(value.locations));
    formData.append('guides', JSON.stringify(value.guides));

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

    try {
      const payload = await adminRequest(
        isEdit
          ? `/api/admin/tours/${encodeURIComponent(tour.id)}`
          : '/api/admin/tours',
        {
          method: isEdit ? 'PATCH' : 'POST',
          body: formData,
        }
      );

      if (!payload?.tour) {
        throw new Error('The API returned an unexpected tour response.');
      }

      let savedTour = payload.tour;
      let mediaWarning = '';

      if (
        canUseMediaLibrary &&
        (mainLibraryAssets.length || galleryLibraryAssets.length)
      ) {
        const attachResult = await attachContentLibraryAssets(adminRequest, {
          resourceType: 'tour',
          resourceId: savedTour.id,
          mainImageAssets: mainLibraryAssets,
          galleryAssets: galleryLibraryAssets,
        });

        if (attachResult.failures.length) {
          mediaWarning = contentAttachWarning(attachResult, 'tour');
        }

        if (attachResult.attempted) {
          try {
            const refreshed = await adminRequest(
              `/api/admin/tours/${encodeURIComponent(savedTour.id)}`
            );
            if (refreshed?.tour) savedTour = refreshed.tour;
          } catch (refreshError) {
            if (refreshError?.status === 401) throw refreshError;
          }
        }
      }

      setMainImageFiles([]);
      setGalleryFiles([]);
      setMainLibraryAssets([]);
      setGalleryLibraryAssets([]);
      if (mediaWarning) setFormError(mediaWarning);
      onSaved?.(savedTour, mediaWarning ? { mediaWarning } : undefined);
    } catch (error) {
      if (error?.status === 401) {
        await router.replace('/signin');
        return;
      }

      if (error?.errors && typeof error.errors === 'object') {
        setErrors(error.errors);
      } else {
        setFormError(
          error?.message || 'We could not save that tour. Please try again.'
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
        <h2 className="text-lg font-semibold">Tour details</h2>
        <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
          The slug is generated from the tour name when it is saved.
        </p>

        <div className="mt-5 space-y-5">
          <FormField
            id="tour-name"
            label="Name"
            error={errors.name}
            hint="Between 10 and 40 characters."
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
            id="tour-attraction"
            label="Attraction"
            error={errors.attraction}
            hint={
              attractionLoading
                ? 'Loading attractions…'
                : 'Choose the attraction this tour belongs to.'
            }
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={form.attraction}
                onChange={(event) =>
                  updateField('attraction', event.target.value)
                }
                className="admin-field"
                disabled={attractionLoading}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              >
                <option value="">Choose an attraction</option>
                {attractionChoices.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.attractionName || option.name || option.id}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          {attractionError ? (
            <InlineMessage tone="error">{attractionError}</InlineMessage>
          ) : null}

          <FormField
            id="tour-category"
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

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="tour-duration"
              label="Duration"
              error={errors.duration}
              hint="Number of days."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="1"
                  step="1"
                  value={form.duration}
                  onChange={(event) =>
                    updateField('duration', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="tour-max-group-size"
              label="Maximum group size"
              error={errors.maxGroupSize}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="1"
                  step="1"
                  value={form.maxGroupSize}
                  onChange={(event) =>
                    updateField('maxGroupSize', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="tour-difficulty"
              label="Difficulty"
              error={errors.difficulty}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={form.difficulty}
                  onChange={(event) =>
                    updateField('difficulty', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  {TOUR_DIFFICULTIES.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>
                      {TOUR_DIFFICULTY_LABELS[difficulty]}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="tour-currency"
              label="Currency"
              error={errors.currency}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={form.currency}
                  onChange={(event) =>
                    updateField('currency', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  {TOUR_CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="tour-price"
              label="Price"
              error={errors.price}
              hint="In major currency units."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(event) =>
                    updateField('price', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="tour-price-discount"
              label="Discount price"
              optional
              error={errors.priceDiscount}
              hint="Leave blank when there is no discount. Enter 0 to remove an existing discount."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.priceDiscount}
                  onChange={(event) =>
                    updateField('priceDiscount', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>

          <FormField
            id="tour-summary"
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
            id="tour-description"
            label="Description"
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
        </div>
      </section>

      <section className="admin-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Departure dates</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Add at least one published departure date.
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={addDate}>
            Add departure date
          </Button>
        </div>

        {errors.startDates ? (
          <p role="alert" className="mt-3 text-[13px] leading-[18px] text-danger">
            {errors.startDates}
          </p>
        ) : null}

        <div className="mt-4 space-y-3">
          {startDates.map((date, index) => (
            <div key={index} className="flex flex-wrap items-end gap-3">
              <FormField
                id={`tour-start-date-${index}`}
                label={`Departure date ${index + 1}`}
                className="min-w-[200px] flex-1"
              >
                {({ id }) => (
                  <input
                    id={id}
                    type="date"
                    value={date}
                    onChange={(event) =>
                      updateDate(index, event.target.value)
                    }
                    className="admin-field"
                  />
                )}
              </FormField>
              <Button
                type="button"
                variant="danger-subtle"
                size="sm"
                disabled={startDates.length <= 1}
                onClick={() => removeDate(index)}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Itinerary locations</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Add at least one location with coordinates.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={addLocation}
          >
            Add location
          </Button>
        </div>

        {errors.locations ? (
          <p role="alert" className="mt-3 text-[13px] leading-[18px] text-danger">
            {errors.locations}
          </p>
        ) : null}

        <div className="mt-4 space-y-4">
          {locations.map((location, index) => (
            <div
              key={location.key}
              className="rounded-2xl border border-line-soft bg-surface-raised p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-ink">
                  Location {index + 1}
                </p>
                <Button
                  type="button"
                  variant="danger-subtle"
                  size="sm"
                  disabled={locations.length <= 1}
                  onClick={() => removeLocation(location.key)}
                >
                  Remove
                </Button>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField
                  id={`location-address-${location.key}`}
                  label="Address or place"
                  optional
                >
                  {({ id }) => (
                    <input
                      id={id}
                      type="text"
                      value={location.address}
                      onChange={(event) =>
                        updateLocation(
                          location.key,
                          'address',
                          event.target.value
                        )
                      }
                      className="admin-field"
                    />
                  )}
                </FormField>
                <FormField
                  id={`location-description-${location.key}`}
                  label="Description"
                  optional
                >
                  {({ id }) => (
                    <input
                      id={id}
                      type="text"
                      value={location.description}
                      onChange={(event) =>
                        updateLocation(
                          location.key,
                          'description',
                          event.target.value
                        )
                      }
                      className="admin-field"
                    />
                  )}
                </FormField>
                <FormField
                  id={`location-latitude-${location.key}`}
                  label="Latitude"
                >
                  {({ id }) => (
                    <input
                      id={id}
                      type="number"
                      step="any"
                      value={location.latitude}
                      onChange={(event) =>
                        updateLocation(
                          location.key,
                          'latitude',
                          event.target.value
                        )
                      }
                      className="admin-field"
                    />
                  )}
                </FormField>
                <FormField
                  id={`location-longitude-${location.key}`}
                  label="Longitude"
                >
                  {({ id }) => (
                    <input
                      id={id}
                      type="number"
                      step="any"
                      value={location.longitude}
                      onChange={(event) =>
                        updateLocation(
                          location.key,
                          'longitude',
                          event.target.value
                        )
                      }
                      className="admin-field"
                    />
                  )}
                </FormField>
                <FormField
                  id={`location-day-${location.key}`}
                  label="Day"
                  optional
                  hint="Optional itinerary day number."
                >
                  {({ id }) => (
                    <input
                      id={id}
                      type="number"
                      min="1"
                      step="1"
                      value={location.day}
                      onChange={(event) =>
                        updateLocation(
                          location.key,
                          'day',
                          event.target.value
                        )
                      }
                      className="admin-field"
                    />
                  )}
                </FormField>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-panel p-5 sm:p-6">
        <GuidePicker
          id="tour-guides"
          label="Guides"
          hint="Choose at least one guide or lead guide. Options come from the People module."
          error={errors.guides}
          options={guideChoices}
          value={form.guides}
          onChange={(guides) => updateField('guides', guides)}
          loading={guideLoading}
          loadError={guideError}
        />
      </section>

      <section className="admin-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Images</h2>
        <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
          Uploading a replacement image replaces the existing image. The
          combined upload must stay under 4 MB.
        </p>
        <div className="mt-5 space-y-5">
          <ContentImageField
            id="tour-main-image"
            label="Main image"
            hint="JPEG, PNG, GIF or WebP."
            error={errors.mainImage}
            files={mainImageFiles}
            onFilesChange={handleMainFilesChange}
            existingUrls={
              imageUrl(tour?.mainImage) ? [imageUrl(tour?.mainImage)] : []
            }
          />
          {canUseMediaLibrary ? (
            <ContentLibraryPicker
              id="tour-main-library"
              multiple={false}
              max={1}
              selected={mainLibraryAssets}
              onChange={handleMainLibraryChange}
              hint="Choose an existing library image instead of uploading a new file. Choosing one replaces the selected upload."
            />
          ) : null}
          <ContentImageField
            id="tour-gallery-images"
            label="Gallery images"
            hint="Up to 3 images."
            error={errors.images}
            multiple
            files={galleryFiles}
            onFilesChange={handleGalleryFilesChange}
            existingUrls={galleryUrls(tour?.images)}
          />
          {canUseMediaLibrary ? (
            <ContentLibraryPicker
              id="tour-gallery-library"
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
            onCancel ? onCancel() : router.push('/content/tours')
          }
        >
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? 'Save changes' : 'Create tour'}
        </Button>
      </div>
    </form>
  );
}
