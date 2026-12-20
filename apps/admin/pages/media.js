import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminShell from '../components/AdminShell';
import MediaAssetCard from '../components/media/MediaAssetCard';
import MediaCleanupPanel from '../components/media/MediaCleanupPanel';
import MediaDetailPanel from '../components/media/MediaDetailPanel';
import MediaFilters from '../components/media/MediaFilters';
import MediaUploadForm from '../components/media/MediaUploadForm';
import {
  Button,
  EmptyState,
  ErrorState,
  InlineMessage,
  Pagination,
  Skeleton,
} from '../components/ui';
import { adminRequest } from '../lib/admin-client';
import { requireAdminPage } from '../lib/admin-page';
import { hasPermission } from '../lib/permissions';
import {
  EMPTY_MEDIA_FILTERS,
  MEDIA_PAGE_SIZE,
  mediaAssetDisplayName,
} from '../lib/media';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function MediaLibraryPage({ admin }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'media.manage');
  const canCleanup = hasPermission(admin, 'media.cleanup');
  const [filters, setFilters] = useState(EMPTY_MEDIA_FILTERS);
  const [page, setPage] = useState(1);
  const [assets, setAssets] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [listKey, setListKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(MEDIA_PAGE_SIZE),
      });

      if (filters.search) params.set('search', filters.search);
      if (filters.folder) params.set('folder', filters.folder);
      if (filters.tag) params.set('tag', filters.tag);
      if (filters.status) params.set('status', filters.status);

      try {
        const payload = await adminRequest(
          `/api/admin/media?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        const nextTotalPages = Math.max(
          0,
          Number(payload?.totalPages) || 0
        );
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setAssets(Array.isArray(payload?.assets) ? payload.assets : []);
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load the media library. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, listKey, router]);

  const handleUnauthorized = useCallback(
    () => router.replace('/signin'),
    [router]
  );
  const refreshList = useCallback(
    () => setListKey((key) => key + 1),
    []
  );
  const applyFilters = useCallback((next) => {
    setPage(1);
    setFilters(next);
  }, []);

  const handleUploaded = useCallback(
    (asset) => {
      setNotice('Image uploaded to the media library.');
      refreshList();
      if (asset?.id) setSelectedId(asset.id);
    },
    [refreshList]
  );

  const handleDeleted = useCallback((asset) => {
    setSelectedId(null);
    setNotice(
      `“${mediaAssetDisplayName(asset)}” was deleted from the media library.`
    );
    setListKey((key) => key + 1);
  }, []);

  const hasFilters =
    Boolean(filters.search) ||
    Boolean(filters.folder) ||
    Boolean(filters.tag) ||
    Boolean(filters.status);

  return (
    <AdminShell
      admin={admin}
      title="Media library"
      description="Browse uploaded images, manage metadata and references, and clean up orphaned assets."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={refreshList}
        >
          Refresh
        </Button>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="space-y-6">
        {canManage ? (
          <MediaUploadForm
            onUploaded={handleUploaded}
            onUnauthorized={handleUnauthorized}
          />
        ) : null}

        <MediaFilters
          value={filters}
          onApply={applyFilters}
          loading={status === 'loading'}
        />

        <section aria-label="Media assets">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Media assets</h2>
            {status === 'ready' ? (
              <p className="text-[13px] text-ink-muted">
                <span className="tabular-nums">{totalResults}</span>{' '}
                {totalResults === 1 ? 'asset' : 'assets'}
                {hasFilters ? ' match these filters' : ''}
              </p>
            ) : null}
          </div>

          {status === 'loading' ? (
            <div
              className="admin-panel p-5 sm:p-6"
              role="status"
              aria-live="polite"
            >
              <p className="sr-only">Loading media assets…</p>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <div
                    key={index}
                    className="rounded-2xl border border-line-soft p-3"
                  >
                    <Skeleton className="aspect-[4/3] w-full" />
                    <Skeleton className="mt-3 h-4 w-2/3" />
                    <Skeleton className="mt-2 h-3 w-1/2" />
                  </div>
                ))}
              </div>
            </div>
          ) : status === 'error' ? (
            <ErrorState
              title="We could not load the media library."
              description={error}
              onRetry={refreshList}
            />
          ) : assets.length === 0 ? (
            <EmptyState
              variant="inline"
              title={
                hasFilters
                  ? 'No media assets match these filters.'
                  : 'The media library is empty.'
              }
              description={
                hasFilters
                  ? 'Try a different search, folder, tag or status.'
                  : canManage
                    ? 'Upload an image to get started.'
                    : 'An administrator with media.manage can upload images.'
              }
              action={
                hasFilters ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => applyFilters(EMPTY_MEDIA_FILTERS)}
                  >
                    Clear filters
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <ul
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                aria-label="Media assets"
              >
                {assets.map((asset) => (
                  <MediaAssetCard
                    key={asset.id}
                    asset={asset}
                    selected={selectedId === asset.id}
                    onSelect={setSelectedId}
                  />
                ))}
              </ul>

              {totalPages > 1 ? (
                <Pagination
                  className="mt-4"
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              ) : null}
            </>
          )}
        </section>

        {selectedId ? (
          <MediaDetailPanel
            key={selectedId}
            assetId={selectedId}
            canManage={canManage}
            onChanged={refreshList}
            onDeleted={handleDeleted}
            onClose={() => setSelectedId(null)}
            onUnauthorized={handleUnauthorized}
          />
        ) : null}

        {canCleanup ? (
          <MediaCleanupPanel
            onChanged={refreshList}
            onUnauthorized={handleUnauthorized}
          />
        ) : null}
      </div>
    </AdminShell>
  );
}
