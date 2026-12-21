import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import RecordAuditTimeline from '../../../components/audit/RecordAuditTimeline';
import ContentDeleteAction from '../../../components/content/ContentDeleteAction';
import ContentRecordMeta from '../../../components/content/ContentRecordMeta';
import TourForm from '../../../components/content/TourForm';
import {
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      tourId: String(context.params.tourId),
    },
  };
}

export default function TourDetailPage({ admin, tourId }) {
  const router = useRouter();
  const [tour, setTour] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (router.query.notice !== 'created') return;

    setNotice(
      router.query.mediaWarning === '1'
        ? 'The tour has been created, but some library images could not be attached. Choose those images again in the form or attach them from the Media library.'
        : 'The tour has been created.'
    );
    router.replace(
      `/content/tours/${encodeURIComponent(tourId)}`,
      undefined,
      { shallow: true }
    );
  }, [router, router.query.mediaWarning, router.query.notice, tourId]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/tours/${encodeURIComponent(tourId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.tour) {
          throw new Error('The API returned an unexpected tour response.');
        }

        setTour(payload.tour);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that tour. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router, tourId]);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Tour details"
        description="Edit tour details, departures, locations, guides and media."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading tour…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-64 max-w-full" />
            <Skeleton className="mt-6 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !tour) {
    return (
      <AdminShell
        admin={admin}
        title="Tour details"
        description="Edit tour details, departures, locations, guides and media."
      >
        <ErrorState
          title="We could not load that tour."
          description={
            error ||
            'The tour may have been removed. Return to the tour list to try again.'
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        >
          <Link
            href="/content/tours"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to tours
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const handleSaved = (updated) => {
    setTour((current) => ({
      ...current,
      ...updated,
      attraction:
        updated?.attraction && typeof updated.attraction === 'object'
          ? updated.attraction
          : current?.attraction || updated?.attraction,
      guides: Array.isArray(updated?.guides)
        ? updated.guides
        : current?.guides,
    }));
    setNotice('Changes saved.');
  };

  return (
    <AdminShell
      admin={admin}
      title="Tour details"
      description="Edit tour details, departures, locations, guides and media."
    >
      <Link
        href="/content/tours"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to tours
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="xl:order-1">
          <TourForm
            key={tour.id}
            tour={tour}
            onSaved={handleSaved}
            onCancel={() => router.push('/content/tours')}
          />
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Record</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Reference details generated when the tour is created.
            </p>
            <div className="mt-4">
              <ContentRecordMeta id={tour.id} slug={tour.slug} />
            </div>
          </section>

          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Danger zone</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              This soft-deletes the tour and its reviews. It can be restored
              from deleted records within the retention window.
            </p>
            <div className="mt-4">
              <ContentDeleteAction
                entity="tour"
                description={`Delete “${tour.name}”? This also removes its reviews from public listings.`}
                deleteUrl={`/api/admin/tours/${encodeURIComponent(tour.id)}`}
                onDeleted={() =>
                  router.push('/content/tours?notice=deleted')
                }
              />
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline resourceType="tour" resourceId={tour.id} />
      </div>
    </AdminShell>
  );
}
