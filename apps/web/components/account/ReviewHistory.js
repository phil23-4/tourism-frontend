import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Pagination from '../Pagination';
import ReviewCard from '../attractions/Reviews/ReviewCard';
import ReviewForm from '../attractions/Reviews/ReviewForm';
import { clientRequest } from '../../lib/client-request';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';

function getLoadErrorMessage(error) {
  if (error?.status === 403) {
    return 'Review history is not available for this account type yet.';
  }

  return error?.message || 'We could not load your reviews. Please try again.';
}

export default function ReviewHistory() {
  const router = useRouter();
  const editRef = useRef(null);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('loading');
  const [reviews, setReviews] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [editingReview, setEditingReview] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await clientRequest(
          `/api/reviews/mine?page=${encodeURIComponent(page)}`
        );

        if (!active) return;

        const nextTotalPages = Math.max(1, Number(payload?.totalPages) || 1);

        if (page > nextTotalPages) {
          setPage(nextTotalPages);
          return;
        }

        setReviews(payload?.reviews || []);
        setTotalPages(nextTotalPages);
        setStatus('ready');
      } catch (requestError) {
        if (!active) return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath(
              '/account/reviews',
              sessionNoticeFromError(requestError)
            )
          );
          return;
        }

        setError(getLoadErrorMessage(requestError));
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [page, reloadKey, router]);

  useEffect(() => {
    if (!editingReview) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    editRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
    });
  }, [editingReview]);

  const handleSaved = () => {
    setEditingReview(null);
    setNotice('Your review has been updated.');
    setReloadKey((key) => key + 1);
  };

  const handleDelete = async (review) => {
    const payload = await clientRequest(`/api/reviews/${review.id}`, {
      method: 'DELETE',
    });

    setNotice('The review has been deleted.');
    setReviews((current) =>
      current.filter((item) => item.id !== review.id)
    );

    if (reviews.length === 1 && page > 1) {
      setPage((current) => Math.max(1, current - 1));
    } else if (payload?.context) {
      setReloadKey((key) => key + 1);
    }
  };

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Loading your reviews…</p>
        {[0, 1].map((index) => (
          <div
            key={index}
            className="rounded-2xl border border-[#ebe8e1] bg-white p-6"
          >
            <div className="h-3 w-24 animate-pulse rounded-full bg-[#eeeae2]" />
            <div className="mt-4 h-4 w-32 animate-pulse rounded-full bg-[#f3f1eb]" />
            <div className="mt-4 h-3 w-full animate-pulse rounded-full bg-[#f3f1eb]" />
            <div className="mt-2 h-3 w-3/4 animate-pulse rounded-full bg-[#f3f1eb]" />
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5">
        <p className="text-sm leading-6 text-ink-soft">{error}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="btn-dark btn-sm"
          >
            Try again
          </button>
          <Link href="/profile" className="btn-outline btn-sm">
            Back to profile
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="mb-5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark"
        >
          {notice}
        </p>
      ) : null}

      {editingReview ? (
        <div ref={editRef} className="mb-6">
          <ReviewForm
            key={editingReview.id}
            review={editingReview}
            onSaved={handleSaved}
            onCancel={() => setEditingReview(null)}
          />
        </div>
      ) : null}

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d8d3ca] bg-[#fbfaf7] px-6 py-12 text-center">
          <p className="text-sm text-ink-muted">
            You have not written any reviews yet. Reviews open after you complete
            a booked activity.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/tours" className="btn-dark btn-sm">
              Explore tours
            </Link>
            <Link href="/attractions" className="btn-outline btn-sm">
              Explore attractions
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              target={review.target}
              isOwn
              canEdit
              canDelete
              onEdit={() => {
                setNotice('');
                setEditingReview(review);
              }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="mt-8">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(nextPage) => {
              setEditingReview(null);
              setNotice('');
              setPage(nextPage);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
