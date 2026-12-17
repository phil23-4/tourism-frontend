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
  ATTRACTION_SORT_OPTIONS,
  CONTENT_PAGE_SIZE,
  imageUrl,
  relationName,
} from '../../../lib/content';

const DEFAULT_SORT = 'attractionName:asc';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function AttractionsPage({ admin }) {
  const router = useRouter();
  const [nameDraft, setNameDraft] = useState('');
  const [filters, setFilters] = useState({ attractionName: '', destination: '' });
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [attractions, setAttractions] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [destinationOptions, setDestinationOptions] = useState([]);
  const [destinationLoading, setDestinationLoading] = useState(true);
  const [destinationError, setDestinationError] = useState('');

  useEffect(() => {
    if (router.query.notice !== 'deleted') return;

    setNotice('The attraction has been deleted.');
    router.replace('/content/attractions', undefined, { shallow: true });
  }, [router, router.query.notice]);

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
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setDestinationError(
          requestError?.message ||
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

      if (filters.attractionName) {
        params.set('attractionName', filters.attractionName);
      }
      if (filters.destination) {
        params.set('destination', filters.destination);
      }

      try {
        const payload = await adminRequest(
          `/api/admin/attractions?${params.toString()}`,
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

        setAttractions(
          Array.isArray(payload?.attractions) ? payload.attractions : []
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
            'We could not load attractions. Please try again.'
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
    setFilters({ attractionName: '', destination: '' });
    setNameDraft('');
    setSortBy(DEFAULT_SORT);
  };

  const columns = [
    {
      key: 'attraction',
      header: 'Attraction',
      cellClassName: 'align-middle',
      render: (attraction) => (
        <div className="flex min-w-[240px] items-center gap-3">
          <ContentThumbnail
            url={imageUrl(attraction.mainImage)}
            size="sm"
          />
          <div className="min-w-0">
            <Link
              href={`/content/attractions/${encodeURIComponent(attraction.id)}`}
              className="block font-medium text-ink underline-offset-4 hover:underline"
            >
              {attraction.attractionName || 'Unnamed attraction'}
            </Link>
            <p className="mt-0.5 truncate text-[13px] leading-[18px] text-ink-muted">
              {[attraction.category, attraction.altName]
                .filter(Boolean)
                .join(' · ') || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'destination',
      header: 'Destination',
      cellClassName: 'align-middle',
      render: (attraction) => (
        <span className="text-sm text-ink">
          {relationName(attraction.destination) || '—'}
        </span>
      ),
    },
    {
      key: 'rating',
      header: 'Rating',
      align: 'right',
      cellClassName: 'align-middle',
      render: (attraction) => {
        const rating = Number(attraction.ratingsAverage) || 0;
        const quantity = Number(attraction.ratingsQuantity) || 0;

        return (
          <span className="tabular-nums">
            <span className="font-medium text-ink">
              {rating > 0 ? rating.toFixed(1) : '—'}
            </span>
            <span className="ml-1 text-[13px] text-ink-muted">
              ({quantity})
            </span>
          </span>
        );
      },
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Attractions"
      description="Manage attraction listings, locations and highlight media."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => router.push('/content/attractions/new')}
          >
            Add attraction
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
            setFilters((current) => ({
              ...current,
              attractionName: nameDraft.trim(),
            }));
          }}
        >
          <FormField
            id="attractions-name"
            label="Name"
            optional
            hint="Exact attraction name match."
            className="w-full sm:w-[260px]"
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
            id="attractions-destination"
            label="Destination"
            optional
            className="w-full sm:w-[240px]"
            hint={
              destinationLoading
                ? 'Loading destinations…'
                : destinationError || undefined
            }
          >
            {({ id, describedBy }) => (
              <select
                id={id}
                value={filters.destination}
                onChange={(event) => {
                  setNotice('');
                  setPage(1);
                  setFilters((current) => ({
                    ...current,
                    destination: event.target.value,
                  }));
                }}
                className="admin-field"
                disabled={destinationLoading}
                aria-describedby={describedBy}
              >
                <option value="">All destinations</option>
                {destinationOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name || option.id}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="attractions-sort"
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
                {ATTRACTION_SORT_OPTIONS.map((option) => (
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
          caption="Attractions"
          columns={columns}
          rows={attractions}
          loading={status === 'loading'}
          loadingLabel="Loading attractions…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load attractions."
          onRetry={() => {
            setNotice('');
            setReloadKey((key) => key + 1);
          }}
          empty={
            <EmptyState
              variant="inline"
              title="No attractions match these filters."
              description="Try another name or destination."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[820px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'attraction' : 'attractions'}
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
