import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import ContentThumbnail from '../../../components/content/ContentThumbnail';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  InlineMessage,
  Money,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  CONTENT_PAGE_SIZE,
  TOUR_DIFFICULTIES,
  TOUR_DIFFICULTY_LABELS,
  TOUR_SORT_OPTIONS,
  difficultyLabel,
  imageUrl,
  relationId,
  relationName,
} from '../../../lib/content';

const DEFAULT_SORT = 'name:asc';

const DIFFICULTY_FILTERS = [
  { value: '', label: 'All' },
  ...TOUR_DIFFICULTIES.map((difficulty) => ({
    value: difficulty,
    label: TOUR_DIFFICULTY_LABELS[difficulty],
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function ToursPage({ admin }) {
  const router = useRouter();
  const [nameDraft, setNameDraft] = useState('');
  const [filters, setFilters] = useState({
    name: '',
    attraction: '',
    difficulty: '',
  });
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [tours, setTours] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [attractionOptions, setAttractionOptions] = useState([]);
  const [attractionLoading, setAttractionLoading] = useState(true);
  const [attractionError, setAttractionError] = useState('');

  useEffect(() => {
    if (router.query.notice !== 'deleted') return;

    setNotice('The tour has been deleted.');
    router.replace('/content/tours', undefined, { shallow: true });
  }, [router, router.query.notice]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadAttractions() {
      setAttractionLoading(true);
      setAttractionError('');

      try {
        const payload = await adminRequest(
          '/api/admin/attractions?limit=100&sortBy=attractionName:asc',
          { signal: controller.signal }
        );

        if (!active) return;
        setAttractionOptions(
          Array.isArray(payload?.attractions) ? payload.attractions : []
        );
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setAttractionError(
          requestError?.message ||
            'We could not load attraction options. Please try again.'
        );
      } finally {
        if (active) setAttractionLoading(false);
      }
    }

    loadAttractions();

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

      if (filters.name) params.set('name', filters.name);
      if (filters.attraction) params.set('attraction', filters.attraction);
      if (filters.difficulty) params.set('difficulty', filters.difficulty);

      try {
        const payload = await adminRequest(
          `/api/admin/tours?${params.toString()}`,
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

        setTours(Array.isArray(payload?.tours) ? payload.tours : []);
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
            'We could not load tours. Please try again.'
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
    setFilters({ name: '', attraction: '', difficulty: '' });
    setNameDraft('');
    setSortBy(DEFAULT_SORT);
  };

  const columns = [
    {
      key: 'tour',
      header: 'Tour',
      cellClassName: 'align-middle',
      render: (tour) => (
        <div className="flex min-w-[240px] items-center gap-3">
          <ContentThumbnail
            url={imageUrl(tour.mainImage)}
            size="sm"
          />
          <div className="min-w-0">
            <Link
              href={`/content/tours/${encodeURIComponent(tour.id)}`}
              className="block font-medium text-ink underline-offset-4 hover:underline"
            >
              {tour.name || 'Unnamed tour'}
            </Link>
            <p className="mt-0.5 truncate text-[13px] leading-[18px] text-ink-muted">
              {[tour.category, tour.duration ? `${tour.duration} days` : '']
                .filter(Boolean)
                .join(' · ') || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'attraction',
      header: 'Attraction',
      cellClassName: 'align-middle',
      render: (tour) => {
        const attractionId = relationId(tour.attraction);
        const attraction = attractionOptions.find(
          (option) => option.id === attractionId
        );

        return (
          <span className="text-sm text-ink">
            {relationName(tour.attraction) ||
              attraction?.attractionName ||
              attraction?.name ||
              '—'}
          </span>
        );
      },
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      cellClassName: 'align-middle',
      render: (tour) => (
        <Badge>{difficultyLabel(tour.difficulty)}</Badge>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      cellClassName: 'align-middle',
      render: (tour) => (
        <div>
          <Money
            amount={tour.price}
            currency={tour.currency || 'USD'}
            className="font-medium text-ink"
          />
          {Number(tour.priceDiscount) > 0 ? (
            <p className="mt-0.5 text-[13px] leading-[18px] text-ink-muted">
              Discount{' '}
              <Money
                amount={tour.priceDiscount}
                currency={tour.currency || 'USD'}
              />
            </p>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Tours"
      description="Manage tour itineraries, departures, guides and pricing."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => router.push('/content/tours/new')}>
            Add tour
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
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-soft">
            Difficulty
          </p>
          <FilterChips
            label="Filter tours by difficulty"
            options={DIFFICULTY_FILTERS}
            value={filters.difficulty}
            onChange={(value) => {
              setNotice('');
              setPage(1);
              setFilters((current) => ({
                ...current,
                difficulty: value,
              }));
            }}
          />
        </div>

        <form
          className="mt-5 flex flex-wrap items-end gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setNotice('');
            setPage(1);
            setFilters((current) => ({ ...current, name: nameDraft.trim() }));
          }}
        >
          <FormField
            id="tours-name"
            label="Name"
            optional
            hint="Exact tour name match."
            className="w-full sm:w-[240px]"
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
            id="tours-attraction"
            label="Attraction"
            optional
            className="w-full sm:w-[240px]"
            hint={
              attractionLoading
                ? 'Loading attractions…'
                : attractionError || undefined
            }
          >
            {({ id, describedBy }) => (
              <select
                id={id}
                value={filters.attraction}
                onChange={(event) => {
                  setNotice('');
                  setPage(1);
                  setFilters((current) => ({
                    ...current,
                    attraction: event.target.value,
                  }));
                }}
                className="admin-field"
                disabled={attractionLoading}
                aria-describedby={describedBy}
              >
                <option value="">All attractions</option>
                {attractionOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.attractionName || option.name || option.id}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="tours-sort"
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
                {TOUR_SORT_OPTIONS.map((option) => (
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
          caption="Tours"
          columns={columns}
          rows={tours}
          loading={status === 'loading'}
          loadingLabel="Loading tours…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load tours."
          onRetry={() => {
            setNotice('');
            setReloadKey((key) => key + 1);
          }}
          empty={
            <EmptyState
              variant="inline"
              title="No tours match these filters."
              description="Try another name, attraction or difficulty."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[900px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'tour' : 'tours'}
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
