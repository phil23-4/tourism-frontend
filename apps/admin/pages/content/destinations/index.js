import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import ContentThumbnail from '../../../components/content/ContentThumbnail';
import {
  Button,
  DataTable,
  EmptyState,
  FormField,
  InlineMessage,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  CONTENT_PAGE_SIZE,
  DESTINATION_SORT_OPTIONS,
  formatCoordinates,
  imageUrl,
} from '../../../lib/content';

const DEFAULT_SORT = 'name:asc';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function DestinationsPage({ admin }) {
  const router = useRouter();
  const [nameDraft, setNameDraft] = useState('');
  const [filters, setFilters] = useState({ name: '' });
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [destinations, setDestinations] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (router.query.notice !== 'deleted') return;

    setNotice('The destination has been deleted.');
    router.replace('/content/destinations', undefined, { shallow: true });
  }, [router, router.query.notice]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(CONTENT_PAGE_SIZE),
        sortBy,
      });

      if (filters.name) params.set('name', filters.name);

      try {
        const payload = await adminRequest(
          `/api/admin/destinations?${params.toString()}`,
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

        setDestinations(
          Array.isArray(payload?.destinations) ? payload.destinations : []
        );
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
            'We could not load destinations. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, reloadKey, router, sortBy]);

  const clearFilters = () => {
    setNotice('');
    setPage(1);
    setFilters({ name: '' });
    setNameDraft('');
    setSortBy(DEFAULT_SORT);
  };

  const columns = [
    {
      key: 'destination',
      header: 'Destination',
      cellClassName: 'align-middle',
      render: (destination) => (
        <div className="flex min-w-[260px] items-center gap-3">
          <ContentThumbnail
            url={imageUrl(destination.cover)}
            size="sm"
          />
          <div className="min-w-0">
            <Link
              href={`/content/destinations/${encodeURIComponent(destination.id)}`}
              className="block font-medium text-ink underline-offset-4 hover:underline"
            >
              {destination.name || 'Unnamed destination'}
            </Link>
            <p className="mt-0.5 line-clamp-2 text-[13px] leading-[18px] text-ink-muted">
              {destination.summary || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'keywords',
      header: 'Keywords',
      cellClassName: 'align-middle',
      render: (destination) => (
        <span className="line-clamp-2 max-w-[260px] text-[13px] leading-[18px] text-ink-muted">
          {Array.isArray(destination.keywords) &&
          destination.keywords.length > 0
            ? destination.keywords.join(', ')
            : '—'}
        </span>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      cellClassName: 'align-middle',
      render: (destination) => (
        <span className="tabular-nums text-[13px] leading-[18px] text-ink-muted">
          {formatCoordinates(destination.location) || '—'}
        </span>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Destinations"
      description="Manage destination guides and their catalogue metadata."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => router.push('/content/destinations/new')}
          >
            Add destination
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={status === 'loading'}
            onClick={() => {
              setNotice('');
              setReloadKey((key) => key + 1);
            }}
          >
            Refresh
          </Button>
        </div>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="admin-panel p-5 sm:p-6">
        <form
          className="flex flex-wrap items-end gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setNotice('');
            setPage(1);
            setFilters({ name: nameDraft.trim() });
          }}
        >
          <FormField
            id="destinations-name"
            label="Name"
            optional
            hint="Exact destination name match."
            className="w-full sm:w-[280px]"
          >
            {({ id, describedBy }) => (
              <input
                id={id}
                type="text"
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                className="admin-field"
                aria-describedby={describedBy}
                autoComplete="off"
              />
            )}
          </FormField>

          <FormField
            id="destinations-sort"
            label="Sort"
            className="w-full sm:w-[220px]"
          >
            {({ id }) => (
              <select
                id={id}
                value={sortBy}
                onChange={(event) => {
                  setNotice('');
                  setPage(1);
                  setSortBy(event.target.value);
                }}
                className="admin-field"
              >
                {DESTINATION_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <Button type="submit" variant="secondary">
            Search
          </Button>
          <Button type="button" variant="soft" onClick={clearFilters}>
            Clear filters
          </Button>
        </form>
      </div>

      <div className="mt-6">
        <DataTable
          caption="Destinations"
          columns={columns}
          rows={destinations}
          loading={status === 'loading'}
          loadingLabel="Loading destinations…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load destinations."
          onRetry={() => {
            setNotice('');
            setReloadKey((key) => key + 1);
          }}
          empty={
            <EmptyState
              variant="inline"
              title="No destinations match these filters."
              description="Try another name or clear the filters."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[760px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'destination' : 'destinations'}
          </p>
          {totalPages > 1 ? (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => {
                setNotice('');
                setPage(nextPage);
              }}
            />
          ) : null}
        </div>
      ) : null}
    </AdminShell>
  );
}
