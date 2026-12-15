import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Reviews from './Review';
import ReviewForm from './ReviewForm';
import { useAuth } from '../../../hooks/useAuth';
import { clientRequest } from '../../../lib/client-request';
import {
  canAuthorReviews,
  canManageReviews,
  canModerateReviews,
  findReviewByAuthor,
  reviewEligibilityMessage,
} from '../../../lib/reviews';

export default function ReviewsSection({
  target,
  heading,
  emptyMessage,
  initialReviews = [],
  initialRatingsAverage = 0,
  initialRatingsQuantity = 0,
  onSummaryChange,
}) {
  const router = useRouter();
  const headingId = useId();
  const composerRef = useRef(null);
  const summaryCallbackRef = useRef(null);
  const { user, ready } = useAuth();
  const [reviews, setReviews] = useState(initialReviews);
  const [summary, setSummary] = useState({
    ratingsAverage: Number(initialRatingsAverage) || 0,
    ratingsQuantity:
      Number(initialRatingsQuantity) || initialReviews.length || 0,
  });
  const [context, setContext] = useState(null);
  const [contextStatus, setContextStatus] = useState('idle');
  const [contextError, setContextError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [notice, setNotice] = useState('');

  const applyContext = useCallback((next) => {
    if (!next) return;

    const nextReviews = Array.isArray(next.reviews) ? next.reviews : [];
    const nextSummary = {
      ratingsAverage: Number(next.ratingsAverage) || 0,
      ratingsQuantity:
        Number.isFinite(Number(next.ratingsQuantity))
          ? Number(next.ratingsQuantity)
          : nextReviews.length,
    };

    setReviews(nextReviews);
    setSummary(nextSummary);
    summaryCallbackRef.current?.(nextSummary);
    setContext(next);
    setContextStatus('ready');
    setContextError('');
  }, []);

  useEffect(() => {
    summaryCallbackRef.current = onSummaryChange;
  }, [onSummaryChange]);

  useEffect(() => {
    let active = true;

    if (!ready) return undefined;

    if (!user) {
      setContext(null);
      setContextStatus('idle');
      setShowForm(false);
      setEditingReview(null);
      return undefined;
    }

    setContextStatus('loading');
    setContextError('');

    clientRequest(
      `/api/reviews/eligibility?type=${encodeURIComponent(
        target.type
      )}&id=${encodeURIComponent(target.id)}`
    )
      .then((payload) => {
        if (!active) return;
        applyContext(payload);
      })
      .catch((error) => {
        if (!active) return;

        if (error?.status === 401) {
          setContext(null);
          setContextStatus('idle');
          return;
        }

        setContextStatus('error');
        setContextError(error.message);
      });

    return () => {
      active = false;
    };
  }, [applyContext, ready, user, target.type, target.id, reloadKey]);

  useEffect(() => {
    if (!showForm && !editingReview) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    composerRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
    });
  }, [showForm, editingReview]);

  const ownReview = user ? findReviewByAuthor(reviews, user.id) : null;
  const canAuthor = context?.canAuthor ?? canAuthorReviews(user?.role);
  const canManage = context?.canManage ?? canManageReviews(user?.role);
  const canModerate = context?.canModerate ?? canModerateReviews(user?.role);
  const average = Number(summary.ratingsAverage) || 0;
  const quantity = Number(summary.ratingsQuantity) || 0;

  const handleSaved = (payload) => {
    const wasEditing = Boolean(editingReview);

    if (payload?.context) {
      applyContext(payload.context);
    } else {
      setReloadKey((key) => key + 1);
    }

    setShowForm(false);
    setEditingReview(null);
    setNotice(
      wasEditing
        ? 'Your review has been updated.'
        : 'Your review has been published.'
    );
  };

  const handleDelete = async (review) => {
    const payload = await clientRequest(`/api/reviews/${review.id}`, {
      method: 'DELETE',
    });

    if (payload?.context) {
      applyContext(payload.context);
    } else {
      setReloadKey((key) => key + 1);
    }

    if (editingReview?.id === review.id) {
      setEditingReview(null);
    }

    setNotice('The review has been deleted.');
  };

  const signInHref = `/login?next=${encodeURIComponent(router.asPath)}`;
  const targetName = target.type === 'attraction' ? 'attraction' : 'tour';

  return (
    <section
      id="reviews"
      className="scroll-mt-24 border-t border-[#ebe8e1]"
      aria-labelledby={headingId}
    >
      <div className="wrap py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Traveller reviews</p>
            <h2
              id={headingId}
              className="mt-3 text-3xl font-semibold tracking-[-0.03em]"
            >
              {heading}
            </h2>
          </div>
          {quantity > 0 ? (
            <p className="text-sm text-ink-muted">
              {average.toFixed(1)} average from {quantity}{' '}
              {quantity === 1 ? 'review' : 'reviews'}
            </p>
          ) : null}
        </div>

        <div className="mt-8" ref={composerRef}>
          {notice ? (
            <p
              role="status"
              aria-live="polite"
              className="mb-6 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark"
            >
              {notice}
            </p>
          ) : null}

          {ready && !user ? (
            <div className="mb-8 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
              <div>
                <p className="text-sm font-semibold text-ink">
                  Travelled with us?
                </p>
                <p className="mt-1 text-sm leading-6 text-ink-soft">
                  Sign in to write a review. Reviews are open to travellers with
                  a completed booking.
                </p>
              </div>
              <Link href={signInHref} className="btn-dark mt-4 shrink-0 sm:mt-0">
                Sign in to review
              </Link>
            </div>
          ) : null}

          {ready && user && contextStatus === 'loading' ? (
            <p
              role="status"
              className="mb-8 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] px-5 py-4 text-sm text-ink-muted"
            >
              Checking your review options…
            </p>
          ) : null}

          {ready && user && contextStatus === 'error' ? (
            <div className="mb-8 rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5">
              <p role="alert" className="text-sm leading-6 text-ink-soft">
                {contextError ||
                  'We could not check your review eligibility right now.'}
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="btn-outline btn-sm mt-3"
              >
                Try again
              </button>
            </div>
          ) : null}

          {user && showForm ? (
            <div className="mb-8">
              <ReviewForm
                key="new-review"
                targetType={target.type}
                targetId={target.id}
                onSaved={handleSaved}
                onCancel={() => {
                  setShowForm(false);
                  setNotice('');
                }}
              />
            </div>
          ) : null}

          {user && editingReview ? (
            <div className="mb-8">
              <ReviewForm
                key={editingReview.id}
                targetType={target.type}
                targetId={target.id}
                review={editingReview}
                onSaved={handleSaved}
                onCancel={() => setEditingReview(null)}
              />
            </div>
          ) : null}

          {user &&
          contextStatus === 'ready' &&
          !showForm &&
          !editingReview ? (
            <>
              {ownReview ? (
                <div className="mb-8 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] px-5 py-4">
                  <p className="text-sm leading-6 text-ink-soft">
                    You have already reviewed this {targetName}. Thank you for
                    helping future travellers.
                  </p>
                </div>
              ) : canAuthor && context?.eligible ? (
                <div className="mb-8 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      You&apos;ve completed this {targetName}.
                    </p>
                    <p className="mt-1 text-sm leading-6 text-ink-soft">
                      Share your experience with travellers planning their own
                      trip.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(true);
                      setEditingReview(null);
                      setNotice('');
                    }}
                    className="btn-dark mt-4 shrink-0 sm:mt-0"
                  >
                    Write a review
                  </button>
                </div>
              ) : canAuthor ? (
                <div className="mb-8 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] px-5 py-4">
                  <p className="text-sm leading-6 text-ink-soft">
                    {reviewEligibilityMessage(context?.reason, target.type)}
                  </p>
                </div>
              ) : canModerate ? (
                <div className="mb-8 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] px-5 py-4">
                  <p className="text-sm leading-6 text-ink-soft">
                    Administrators can remove reviews that break the
                    guidelines. Reviews cannot be edited by moderators.
                  </p>
                </div>
              ) : null}
            </>
          ) : null}
        </div>

        <div className="mt-2">
          {reviews.length > 0 ? (
            <Reviews
              reviews={reviews}
              currentUserId={user?.id}
              canManage={canManage}
              canModerate={canModerate}
              onEdit={(review) => {
                setEditingReview(review);
                setShowForm(false);
                setNotice('');
              }}
              onDelete={handleDelete}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-[#dcd8d0] bg-[#fbfaf7] px-6 py-12 text-center">
              <p className="text-sm text-ink-muted">{emptyMessage}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
