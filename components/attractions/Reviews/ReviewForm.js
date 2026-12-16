import { useId, useState } from 'react';
import { StarIcon as SolidStarIcon } from '@heroicons/react/24/solid';
import { StarIcon as OutlineStarIcon } from '@heroicons/react/24/outline';
import { clientRequest } from '../../../lib/client-request';
import {
  REVIEW_MAX_LENGTH,
  REVIEW_MIN_LENGTH,
  validateReviewInput,
  validateReviewUpdate,
} from '../../../lib/reviews';

export default function ReviewForm({
  targetType,
  targetId,
  review = null,
  onSaved,
  onCancel,
}) {
  const formId = useId();
  const [text, setText] = useState(review?.review || '');
  const [rating, setRating] = useState(
    review && Number(review.rating) >= 1 && Number(review.rating) <= 5
      ? Number(review.rating)
      : 0
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const ratingName = `rating-${formId}`;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setError('');

    const validation = review
      ? validateReviewUpdate({ review: text, rating })
      : validateReviewInput({ review: text, rating });

    if (!validation.valid) {
      setError(Object.values(validation.errors)[0]);
      return;
    }

    setSaving(true);

    try {
      const payload = review
        ? await clientRequest(`/api/reviews/${review.id}`, {
            method: 'PATCH',
            body: validation.value,
          })
        : await clientRequest('/api/reviews', {
            method: 'POST',
            body: {
              targetType,
              targetId,
              review: validation.value.review,
              rating: validation.value.rating,
            },
          });

      onSaved?.(payload);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#ebe8e1] bg-white p-5 sm:p-6"
    >
      <h3 className="text-lg font-semibold tracking-[-0.02em] text-ink">
        {review ? 'Edit your review' : 'Share your experience'}
      </h3>
      <p className="mt-1 text-sm leading-6 text-ink-muted">
        Tell other travellers what stood out. Reviews are published under your
        display name.
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      <fieldset className="mt-6">
        <legend className="label">Your rating</legend>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className="inline-flex cursor-pointer rounded-md p-0.5 focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2"
              >
                <input
                  type="radio"
                  name={ratingName}
                  value={value}
                  checked={rating === value}
                  onChange={() => {
                    setRating(value);
                    setError('');
                  }}
                  className="sr-only"
                />
                {value <= rating ? (
                  <SolidStarIcon
                    className="h-8 w-8 text-ink"
                    aria-hidden="true"
                  />
                ) : (
                  <OutlineStarIcon
                    className="h-8 w-8 text-black/20"
                    aria-hidden="true"
                  />
                )}
                <span className="sr-only">
                  {value} {value === 1 ? 'star' : 'stars'}
                </span>
              </label>
            ))}
          </div>
          <span className="text-sm text-ink-muted">
            {rating ? `${rating} out of 5` : 'Select a rating'}
          </span>
        </div>
      </fieldset>

      <div className="mt-6">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor={`${formId}-review`} className="label">
            Your review
          </label>
          <span
            id={`${formId}-count`}
            className="mb-2 text-xs text-ink-muted"
          >
            {text.length}/{REVIEW_MAX_LENGTH}
          </span>
        </div>
        <textarea
          id={`${formId}-review`}
          name="review"
          rows={5}
          minLength={REVIEW_MIN_LENGTH}
          maxLength={REVIEW_MAX_LENGTH}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError('');
          }}
          aria-describedby={`${formId}-hint ${formId}-count`}
          className="field resize-y"
          placeholder="What made it memorable? What should future travellers know?"
          required
        />
        <p id={`${formId}-hint`} className="mt-2 text-xs leading-5 text-ink-muted">
          Use between {REVIEW_MIN_LENGTH} and {REVIEW_MAX_LENGTH} characters.
          Please keep it respectful and relevant to your experience.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-dark" disabled={saving} aria-busy={saving}>
          {saving
            ? review
              ? 'Saving…'
              : 'Publishing…'
            : review
              ? 'Save changes'
              : 'Publish review'}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="btn-outline"
            disabled={saving}
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
