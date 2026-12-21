import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import RecordAuditTimeline from '../../../components/audit/RecordAuditTimeline';
import AttractionForm from '../../../components/content/AttractionForm';
import ContentDeleteAction from '../../../components/content/ContentDeleteAction';
import ContentRecordMeta from '../../../components/content/ContentRecordMeta';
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
      attractionId: String(context.params.attractionId),
    },
  };
}

export default function AttractionDetailPage({ admin, attractionId }) {
  const router = useRouter();
  const [attraction, setAttraction] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (router.query.notice !== 'created') return;

    setNotice(
      router.query.mediaWarning === '1'
        ? 'The attraction has been created, but some library images could not be attached. Choose those images again in the form or attach them from the Media library.'
        : 'The attraction has been created.'
    );
    router.replace(
      `/content/attractions/${encodeURIComponent(attractionId)}`,
      undefined,
      { shallow: true }
    );
  }, [attractionId, router, router.query.mediaWarning, router.query.notice]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/attractions/${encodeURIComponent(attractionId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.attraction) {
          throw new Error(
            'The API returned an unexpected attraction response.'
          );
        }

        setAttraction(payload.attraction);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that attraction. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attractionId, reloadKey, router]);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Attraction details"
        description="Edit attraction content, location, highlights and media."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading attraction…</p>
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

  if (status === 'error' || !attraction) {
    return (
      <AdminShell
        admin={admin}
        title="Attraction details"
        description="Edit attraction content, location, highlights and media."
      >
        <ErrorState
          title="We could not load that attraction."
          description={
            error ||
            'The attraction may have been removed. Return to the attraction list to try again.'
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        >
          <Link
            href="/content/attractions"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to attractions
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const handleSaved = (updated) => {
    setAttraction((current) => ({
      ...current,
      ...updated,
      destination:
        updated?.destination && typeof updated.destination === 'object'
          ? updated.destination
          : current?.destination || updated?.destination,
    }));
    setNotice('Changes saved.');
  };

  return (
    <AdminShell
      admin={admin}
      title="Attraction details"
      description="Edit attraction content, location, highlights and media."
    >
      <Link
        href="/content/attractions"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to attractions
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="xl:order-1">
          <AttractionForm
            key={attraction.id}
            attraction={attraction}
            onSaved={handleSaved}
            onCancel={() => router.push('/content/attractions')}
          />
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Record</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Reference details generated when the attraction is created.
            </p>
            <div className="mt-4">
              <ContentRecordMeta
                id={attraction.id}
                slug={attraction.slug}
              />
            </div>
          </section>

          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Danger zone</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              This soft-deletes the attraction and cascades to its tours and
              related reviews. It can be restored from deleted records within
              the retention window.
            </p>
            <div className="mt-4">
              <ContentDeleteAction
                entity="attraction"
                description={`Delete “${attraction.attractionName}”? This cascades to its tours and related reviews.`}
                deleteUrl={`/api/admin/attractions/${encodeURIComponent(
                  attraction.id
                )}`}
                onDeleted={() =>
                  router.push('/content/attractions?notice=deleted')
                }
              />
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline
          resourceType="attraction"
          resourceId={attraction.id}
        />
      </div>
    </AdminShell>
  );
}
