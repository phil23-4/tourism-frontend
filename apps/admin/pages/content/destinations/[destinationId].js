import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import RecordAuditTimeline from '../../../components/audit/RecordAuditTimeline';
import ContentDeleteAction from '../../../components/content/ContentDeleteAction';
import ContentRecordMeta from '../../../components/content/ContentRecordMeta';
import DestinationForm from '../../../components/content/DestinationForm';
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
      destinationId: String(context.params.destinationId),
    },
  };
}

export default function DestinationDetailPage({ admin, destinationId }) {
  const router = useRouter();
  const [destination, setDestination] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (router.query.notice !== 'created') return;

    setNotice('The destination has been created.');
    router.replace(
      `/content/destinations/${encodeURIComponent(destinationId)}`,
      undefined,
      { shallow: true }
    );
  }, [destinationId, router, router.query.notice]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/destinations/${encodeURIComponent(destinationId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.destination) {
          throw new Error(
            'The API returned an unexpected destination response.'
          );
        }

        setDestination(payload.destination);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that destination. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [destinationId, reloadKey, router]);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Destination details"
        description="Edit destination metadata and cover media."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading destination…</p>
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

  if (status === 'error' || !destination) {
    return (
      <AdminShell
        admin={admin}
        title="Destination details"
        description="Edit destination metadata and cover media."
      >
        <ErrorState
          title="We could not load that destination."
          description={
            error ||
            'The destination may have been removed. Return to the destination list to try again.'
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        >
          <Link
            href="/content/destinations"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to destinations
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const handleSaved = (updated) => {
    setDestination((current) => ({ ...current, ...updated }));
    setNotice('Changes saved.');
  };

  return (
    <AdminShell
      admin={admin}
      title="Destination details"
      description="Edit destination metadata and cover media."
    >
      <Link
        href="/content/destinations"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to destinations
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="xl:order-1">
          <DestinationForm
            key={destination.id}
            destination={destination}
            onSaved={handleSaved}
            onCancel={() => router.push('/content/destinations')}
          />
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Record</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Reference details generated when the destination is created.
            </p>
            <div className="mt-4">
              <ContentRecordMeta
                id={destination.id}
                slug={destination.slug}
              />
            </div>
          </section>

          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Danger zone</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              This soft-deletes the destination and cascades to its
              attractions, tours and related reviews. It can be restored from
              deleted records within the retention window.
            </p>
            <div className="mt-4">
              <ContentDeleteAction
                entity="destination"
                description={`Delete “${destination.name}”? This cascades to its attractions, tours and related reviews.`}
                deleteUrl={`/api/admin/destinations/${encodeURIComponent(
                  destination.id
                )}`}
                onDeleted={() =>
                  router.push('/content/destinations?notice=deleted')
                }
              />
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline
          resourceType="destination"
          resourceId={destination.id}
        />
      </div>
    </AdminShell>
  );
}
