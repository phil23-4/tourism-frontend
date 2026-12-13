import { Fragment, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import {
  FunnelIcon,
  ChevronDownIcon,
  MinusIcon,
  PlusIcon,
  MapPinIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  Squares2X2Icon,
  Bars3BottomLeftIcon,
} from '@heroicons/react/24/solid';
import { Disclosure, Menu, Transition } from '@headlessui/react';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import { loadTours } from '../lib/data';
import Pagination from '../components/Pagination';
import SearchBar from '../components/common/SearchBar';
import FilterDrawer from '../components/common/FilterDrawer';
import TourCard from '../components/tours/TourCards';
import { parseListingQuery, toListingQuery } from '../lib/listing-query';

const URL_FILTER_KEYS = ['category', 'duration', 'price', 'distance'];

const sortOptions = [
  { name: 'Name', value: 'name:asc', current: false },
  {
    name: 'Duration: Short to Long',
    value: 'duration:asc',
    current: false,
  },
  {
    name: 'Duration: Long to Short',
    value: 'duration:desc',
    current: false,
  },
  {
    name: 'Price: Low to High',
    value: 'price:asc',
    current: false,
  },
  {
    name: 'Price: High to Low',
    value: 'price:desc',
    current: false,
  },
  {
    name: 'Rating: High to Low',
    value: 'ratingsAverage:desc',
    current: false,
  },
];

const buildFilterSections = (categories = []) => [
  {
    id: 'category',
    name: 'Tour Type',
    options: categories.map((category) => ({
      value: category,
      label: category,
      checked: false,
    })),
  },
  {
    id: 'duration',
    name: 'Duration',
    options: [
      { value: '1-3', label: '1-3 Days', checked: false },
      { value: '4-7', label: '4-7 Days', checked: false },
      { value: '8-14', label: '8-14 Days', checked: false },
      { value: '15-999', label: '15+ Days', checked: false },
    ],
  },
  {
    id: 'price',
    name: 'Price Range',
    options: [
      { value: '0-1000', label: 'Under $1,000', checked: false },
      { value: '1000-2500', label: '$1,000 - $2,500', checked: false },
      { value: '2500-5000', label: '$2,500 - $5,000', checked: false },
      { value: '5000-999999', label: '$5,000+', checked: false },
    ],
  },
  {
    id: 'distance',
    name: 'Distance',
    options: [
      { value: '25', label: 'Within 25 km', checked: false },
      { value: '50', label: 'Within 50 km', checked: false },
      { value: '100', label: 'Within 100 km', checked: false },
    ],
  },
];

export async function getStaticProps() {
  try {
    const { tours } = await loadTours();
    const categories = [
      ...new Set(tours.map((tour) => tour.category).filter(Boolean)),
    ];

    return {
      props: {
        initialTours: tours,
        categories,
      },
      revalidate: 300,
    };
  } catch (error) {
    console.error('Error loading tours:', error);
    return {
      props: {
        initialTours: [],
        categories: [],
      },
      revalidate: 300,
    };
  }
}

function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

// Add this helper function near your other utility functions
const getSelectedFilters = (activeFilters, filters) => {
  const selected = [];

  Object.entries(activeFilters).forEach(([sectionId, values]) => {
    const section = filters.find((f) => f.id === sectionId);
    if (section && values) {
      Object.entries(values).forEach(([value, isActive]) => {
        if (isActive) {
          const option = section.options.find((opt) => opt.value === value);
          if (option) {
            selected.push({
              section: section.name,
              label: option.label,
              value: option.value,
              sectionId: section.id,
            });
          }
        }
      });
    }
  });

  return selected;
};

// Add this helper function
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) *
    Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
};

const deg2rad = (deg) => {
  return deg * (Math.PI / 180);
};

export default function Tours({ initialTours, categories = [] }) {
  const filterSections = useMemo(
    () => buildFilterSections(categories),
    [categories]
  );

  const router = useRouter();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [tours, setTours] = useState(initialTours);
  const [activeFilters, setActiveFilters] = useState({});
  const [activeSort, setActiveSort] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const resultsRef = useRef(null);
  const [displayedTours, setDisplayedTours] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLocationSet, setIsLocationSet] = useState(false);
  const [urlReady, setUrlReady] = useState(false);

  const hasActiveFilters = (filters) => {
    return Object.values(filters).some((filterGroup) =>
      Object.values(filterGroup || {}).some((value) => value)
    );
  };

  // Restore filters, search, sort and page from a shared URL.
  useEffect(() => {
    if (!router.isReady || urlReady) return;

    const parsed = parseListingQuery(router.query, URL_FILTER_KEYS);
    if (Object.keys(parsed.filters).length > 0) setActiveFilters(parsed.filters);
    if (parsed.searchQuery) setSearchQuery(parsed.searchQuery);
    if (parsed.sort) setActiveSort(parsed.sort);
    if (parsed.page > 1) setCurrentPage(parsed.page);
    setUrlReady(true);
  }, [router.isReady, router.query, urlReady]);

  // Keep the URL shareable as the listing state changes.
  useEffect(() => {
    if (!urlReady) return;

    const params = toListingQuery(
      {
        filters: activeFilters,
        searchQuery,
        sort: activeSort,
        page: currentPage,
      },
      URL_FILTER_KEYS
    );
    const next = params.toString();
    const current = window.location.search.replace(/^\?/, '');
    if (next === current) return;

    router.replace(
      { pathname: router.pathname, query: Object.fromEntries(params) },
      undefined,
      { shallow: true, scroll: false }
    );
  }, [activeFilters, activeSort, searchQuery, currentPage, urlReady, router]);

  useEffect(() => {
    if (!urlReady) return undefined;

    const onPopState = () => {
      const parsed = parseListingQuery(
        Object.fromEntries(new URLSearchParams(window.location.search)),
        URL_FILTER_KEYS
      );
      setActiveFilters(parsed.filters);
      setActiveSort(parsed.sort);
      setSearchQuery(parsed.searchQuery);
      setCurrentPage(parsed.page);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [urlReady]);

  const getUserLocation = () => {
    setIsLoading(true);
    setLocationError(null);

    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) {
        setLocationError('Geolocation is not supported by your browser');
        setIsLoading(false);
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(location);
          setIsLocationSet(true);
          setIsLoading(false);
          resolve(location);
        },
        (error) => {
          console.error('Geolocation error:', error);
          setLocationError(
            error.code === 1
              ? 'Location access denied. Please enable location services.'
              : 'Unable to get your location. Please try again.'
          );
          setIsLoading(false);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0,
        }
      );
    });
  };

  const handleFilterChange = async (sectionId, value, checked) => {
    setIsLoading(true);

    try {
      let location = userLocation;

      if (sectionId === 'distance' && checked) {
        if (!location) {
          location = await getUserLocation();
          if (!location) return;
        }
      }

      const newFilters = {
        ...activeFilters,
        [sectionId]:
          sectionId === 'distance'
            ? { [value]: checked }
            : { ...activeFilters[sectionId], [value]: checked },
      };
      setActiveFilters(newFilters);
      setTours(
        applyFiltersAndSort(initialTours, newFilters, activeSort, location)
      );
    } catch (error) {
      console.error('Error applying filters:', error);
      setLocationError('Failed to apply filters. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSort = (value) => {
    setActiveSort(value);
    const sortedResults = applyFiltersAndSort(tours, activeFilters, value);
    setTours(sortedResults);
  };

  const clearAllFilters = () => {
    setIsLoading(true);
    try {
      // Reset filter states
      setActiveFilters({});
      setActiveSort('');
      setSearchQuery(''); // Clear search
      setTours(initialTours);
      setCurrentPage(1);
      setLocationError(null); // Clear location error

      // Reset pagination
      setCurrentPage(1);
    } finally {
      setIsLoading(false);
    }
  };

  const itemsPerPage = 9;
  const totalPagesCount = Math.max(1, Math.ceil(tours.length / itemsPerPage));
  const paginateResults = (items, page) => {
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return items.slice(start, end);
  };

  const applyFiltersAndSort = useCallback((tours, filters, sort, location = userLocation, query = searchQuery) => {
    let filteredTours = [...tours];

    // Apply filters
    Object.entries(filters).forEach(([filterType, activeValues]) => {
      if (Object.values(activeValues).some((v) => v)) {
        filteredTours = filteredTours.filter((tour) => {
          switch (filterType) {
            case 'category':
              return Object.entries(activeValues).some(
                ([value, isActive]) => isActive && tour.category === value
              );
            case 'duration':
              return Object.entries(activeValues).some(([range, isActive]) => {
                if (!isActive) return false;
                const [min, max] = range.split('-').map(Number);
                return max
                  ? tour.duration >= min && tour.duration <= max
                  : tour.duration >= min;
              });
            case 'price':
              return Object.entries(activeValues).some(([range, isActive]) => {
                if (!isActive) return false;
                const [min, max] = range.split('-').map(Number);
                const price = tour.priceDiscount ?? tour.price;
                return max
                  ? price >= min && price <= max
                  : price >= min;
              });
            case 'distance':
              if (!location || !tour.location?.coordinates) return true;
              return Object.entries(activeValues).some(
                ([distance, isActive]) => {
                  if (!isActive) return false;
                  const maxDistance = parseInt(distance);
                  return (
                    calculateDistance(
                      location.lat,
                      location.lng,
                      tour.location.coordinates[1],
                      tour.location.coordinates[0]
                    ) <= maxDistance
                  );
                }
              );
            default:
              return true;
          }
        });
      }
    });

    // Apply search query
    if (query) {
      filteredTours = filteredTours.filter(
        (tour) =>
          (tour.name || '').toLowerCase().includes(query.toLowerCase()) ||
          (tour.description || '').toLowerCase().includes(query.toLowerCase()) ||
          (tour.location?.address || '')
            .toLowerCase()
            .includes(query.toLowerCase())
      );
    }

    // Apply sorting
    if (sort) {
      const [field, order] = sort.includes(':')
        ? sort.split(':')
        : sort.startsWith('-')
        ? [sort.slice(1), 'desc']
        : [sort, 'asc'];
      filteredTours.sort((a, b) => {
        const compareValue = order === 'asc' ? 1 : -1;
        return a[field] > b[field] ? compareValue : -compareValue;
      });
    }

    return filteredTours;
  }, [userLocation, searchQuery]);

  // Recompute results when the URL restores filters/search/sort on first load.
  useEffect(() => {
    if (!urlReady) return;
    setTours(
      applyFiltersAndSort(
        initialTours,
        activeFilters,
        activeSort,
        userLocation,
        searchQuery
      )
    );
  }, [
    activeFilters,
    activeSort,
    searchQuery,
    userLocation,
    initialTours,
    urlReady,
    applyFiltersAndSort,
  ]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    const paginatedResults = paginateResults(tours, page);
    setDisplayedTours(paginatedResults);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCurrentPage(1);
    setTours(
      applyFiltersAndSort(initialTours, activeFilters, activeSort, userLocation, query)
    );
  };

  useEffect(() => {
    const pages = Math.max(1, Math.ceil(tours.length / itemsPerPage));
    if (currentPage > pages) {
      setCurrentPage(pages);
      return;
    }
    setDisplayedTours(paginateResults(tours, currentPage));
  }, [tours, currentPage]);

  const selectedFilters = getSelectedFilters(activeFilters, filterSections);
  const results = displayedTours.length ? displayedTours : tours;

  return (
    <Layout>
      <Seo
        title="Tours & Experiences"
        description="Find guided tours and experiences across Zimbabwe — safaris, hiking, city tours and heritage walks — with prices, difficulty and availability."
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-white">
          <div className="wrap pb-10 pt-10 sm:pt-14">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <div>
                <p className="eyebrow">Experiences</p>
                <h1 className="display-sm mt-4 max-w-3xl">Tours worth travelling for.</h1>
              </div>
              <p className="pb-1 text-sm text-ink-muted" aria-live="polite">
                {tours.length} {tours.length === 1 ? 'experience' : 'experiences'}
              </p>
            </div>
            <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
              Small-group safaris, river days, city walks and slow journeys —
              led by Zimbabwean guides who know the ground.
            </p>

            <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center">
              <SearchBar
                query={searchQuery}
                onSearch={handleSearch}
                onClear={() => handleSearch('')}
                className="w-full sm:max-w-md"
                placeholder="Search safaris, hikes, city tours…"
                label="Search tours"
              />
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="btn-outline btn-sm gap-2 lg:hidden"
              >
                <FunnelIcon className="h-4 w-4" aria-hidden="true" />
                Filters
                {selectedFilters.length > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[0.625rem] text-white">
                    {selectedFilters.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="wrap pb-24 pt-10">
          <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[248px_minmax(0,1fr)]">
            <aside className="hidden lg:block">
              <form className="sticky top-24 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf7] p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-ink">Filters</h2>
                  {(hasActiveFilters(activeFilters) || activeSort || searchQuery) && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs font-medium text-ink-muted underline underline-offset-2 hover:text-ink"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div className="mt-2">
                  {filterSections.map((section) => (
                    <Disclosure
                      as="div"
                      key={section.id}
                      className="border-b border-[#ebe8e1] py-4 last:border-0"
                      defaultOpen={section.id !== 'distance'}
                    >
                      {({ open }) => (
                        <>
                          <Disclosure.Button className="flex w-full items-center justify-between gap-4 text-left">
                            <span className="text-sm font-medium text-ink">
                              {section.name}
                            </span>
                            {open ? (
                              <MinusIcon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            ) : (
                              <PlusIcon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            )}
                          </Disclosure.Button>

                          <Disclosure.Panel className="space-y-3 pt-4">
                            {section.options.map((option, optionIdx) => (
                              <label
                                key={option.value}
                                className="group flex cursor-pointer items-center gap-3"
                              >
                                <input
                                  id={`filter-${section.id}-${optionIdx}`}
                                  name={`${section.id}[]`}
                                  type="checkbox"
                                  checked={Boolean(
                                    activeFilters?.[section.id]?.[option.value]
                                  )}
                                  className="h-4 w-4 rounded border-[#cfcac1] text-ink focus:ring-ink"
                                  onChange={(event) =>
                                    handleFilterChange(
                                      section.id,
                                      option.value,
                                      event.target.checked
                                    )
                                  }
                                />
                                <span className="text-sm text-ink-soft transition-colors group-hover:text-ink">
                                  {option.label}
                                </span>
                              </label>
                            ))}
                          </Disclosure.Panel>
                        </>
                      )}
                    </Disclosure>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={getUserLocation}
                  disabled={isLoading}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-[#e3dfd7] bg-white px-3 py-2.5 text-xs font-medium text-ink-soft transition hover:border-ink hover:text-ink disabled:opacity-50"
                >
                  {isLoading ? (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink-muted border-t-transparent" />
                  ) : (
                    <MapPinIcon className="h-4 w-4" aria-hidden="true" />
                  )}
                  {isLocationSet ? 'Location added' : 'Use my location'}
                </button>
                {locationError && (
                  <p className="mt-3 text-xs text-red-600" role="status">
                    {locationError}
                  </p>
                )}
              </form>
            </aside>

            <section ref={resultsRef} aria-labelledby="tours-heading" className="scroll-mt-24">
              <h2 id="tours-heading" className="sr-only">
                Tours
              </h2>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebe8e1] pb-4">
                <p className="text-sm text-ink-muted" aria-live="polite">
                  Showing{' '}
                  <span className="font-medium text-ink">{results.length}</span> of{' '}
                  {tours.length}
                </p>

                <div className="flex items-center gap-2">
                  <Menu as="div" className="relative">
                    <Menu.Button className="btn-outline btn-sm gap-1.5">
                      {activeSort
                        ? sortOptions.find((option) => option.value === activeSort)?.name
                        : 'Sort by'}
                      <ChevronDownIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </Menu.Button>
                    <Transition
                      as={Fragment}
                      enter="transition ease-out duration-100"
                      enterFrom="transform opacity-0 scale-95"
                      enterTo="transform opacity-100 scale-100"
                      leave="transition ease-in duration-75"
                      leaveFrom="transform opacity-100 scale-100"
                      leaveTo="transform opacity-0 scale-95"
                    >
                      <Menu.Items className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-[#ebe8e1] bg-white p-1.5 shadow-soft focus:outline-none">
                        {sortOptions.map((option) => (
                          <Menu.Item key={option.value}>
                            {({ active }) => (
                              <button
                                type="button"
                                onClick={() => handleSort(option.value)}
                                className={classNames(
                                  'block w-full rounded-xl px-3 py-2 text-left text-sm',
                                  option.value === activeSort
                                    ? 'bg-[#f1efe9] font-medium text-ink'
                                    : 'text-ink-soft',
                                  active ? 'bg-[#f5f3ee] text-ink' : ''
                                )}
                              >
                                {option.name}
                              </button>
                            )}
                          </Menu.Item>
                        ))}
                      </Menu.Items>
                    </Transition>
                  </Menu>
                </div>
              </div>

              {(selectedFilters.length > 0 || searchQuery || activeSort) && (
                <div className="flex flex-wrap items-center gap-2 pt-4">
                  {searchQuery && (
                    <span className="chip chip-active">
                      “{searchQuery}”
                      <button
                        type="button"
                        onClick={() => handleSearch('')}
                        aria-label="Clear search"
                      >
                        <XMarkIcon className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  )}
                  {selectedFilters.map((filter) => (
                    <span key={`${filter.sectionId}-${filter.value}`} className="chip">
                      {filter.label}
                      <button
                        type="button"
                        onClick={() =>
                          handleFilterChange(filter.sectionId, filter.value, false)
                        }
                        aria-label={`Remove ${filter.section} filter: ${filter.label}`}
                      >
                        <XMarkIcon className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-8">
                {isLoading ? (
                  <div className="flex min-h-[360px] items-center justify-center">
                    <span className="h-10 w-10 animate-spin rounded-full border-2 border-ink border-t-transparent" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                    {results.map((tour, index) => (
                      <TourCard key={tour.id} experience={tour} index={index} />
                    ))}
                  </div>
                )}

                {!isLoading && results.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-[#dcd8d0] bg-[#fbfaf7] px-6 py-16 text-center">
                    <MagnifyingGlassIcon className="mx-auto h-8 w-8 text-ink-muted" aria-hidden="true" />
                    <h3 className="mt-4 text-xl font-semibold text-ink">No tours found</h3>
                    <p className="mx-auto mt-2 max-w-sm text-sm text-ink-muted">
                      Try a broader search, or remove a filter or two.
                    </p>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="btn-dark btn-sm mt-6"
                    >
                      Clear all filters
                    </button>
                  </div>
                )}

                {totalPagesCount > 1 && (
                  <div className="mt-14 flex justify-center">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPagesCount}
                      onPageChange={handlePageChange}
                    />
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>
      </div>

      <FilterDrawer
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        sections={filterSections}
        activeFilters={activeFilters}
        onChange={handleFilterChange}
        onClear={clearAllFilters}
        resultCount={tours.length}
      />
    </Layout>
  );
}
