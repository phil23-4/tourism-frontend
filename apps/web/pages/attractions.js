import {
  Fragment,
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from 'react';
import { useRouter } from 'next/router';
import { Disclosure, Menu, Transition } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import {
  StarIcon,
  ChevronDownIcon,
  FunnelIcon,
  MinusIcon,
  PlusIcon,
  Squares2X2Icon,
  MapPinIcon,
  Bars3BottomLeftIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/solid';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import {
  loadAttraction,
  loadAttractionCategories,
  loadDestinations,
} from '../lib/data';
import Pagination from '../components/Pagination';
import AttractionCard from '../components/attractions/AttractionCard';
import SearchBar from '../components/common/SearchBar';
import FilterDrawer from '../components/common/FilterDrawer';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import TabNavigation from '../components/common/TabNav';
import { isWithinDistance as isWithinDistanceKm } from '../lib/geo';
import { parseListingQuery, toListingQuery } from '../lib/listing-query';

const URL_FILTER_KEYS = ['category', 'region', 'rating', 'distance'];

const sortOptions = [
  {
    name: 'Most Popular',
    value: '-ratingsAverage',
    current: false,
  },
  {
    name: 'Name (A-Z)',
    value: 'name',
    current: false,
  },
  {
    name: 'Name (Z-A)',
    value: '-name',
    current: false,
  },
  {
    name: 'Rating: Low to High',
    value: 'ratingsAverage',
    current: false,
  },
];

const buildFilterSections = (categories = [], destinations = []) => [
  {
    id: 'category',
    name: 'Category',
    options: categories.map((category) => ({
      value: category,
      label: category,
      checked: false,
    })),
  },
  {
    id: 'location',
    name: 'Region',
    options: destinations.map((destination) => ({
      value: destination.id,
      label: destination.name,
      checked: false,
    })),
  },
  {
    id: 'rating',
    name: 'Rating',
    options: [1, 2, 3, 4, 5].map((rating) => ({
      value: String(rating),
      label:
        rating === 5
          ? '5 Stars'
          : `${rating}+ Star${rating > 1 ? 's' : ''}`,
      checked: false,
    })),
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
    const [allDestinations, categories, attractionsData] = await Promise.all([
      loadDestinations(),
      loadAttractionCategories(),
      loadAttraction(),
    ]);

    return {
      props: {
        destinations: allDestinations || [],
        categories: categories || [],
        initialAttractions: attractionsData.attractions || [],
        totalPages: attractionsData.totalPages || 1,
      },
      revalidate: 300,
    };
  } catch (error) {
    console.error('Error in getStaticProps:', error);
    return {
      props: {
        destinations: [],
        categories: [],
        initialAttractions: [],
        totalPages: 1,
      },
      revalidate: 300,
    };
  }
}

function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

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

const hasActiveFilters = (filters) =>
  Object.values(filters).some((filterGroup) =>
    Object.values(filterGroup || {}).some((value) => value)
  );

const sortAttractions = (attractions, sort) => {
  const sortedAttractions = [...attractions];

  switch (sort) {
    case 'name':
      sortedAttractions.sort((a, b) =>
        a.attractionName.localeCompare(b.attractionName)
      );
      break;
    case '-name':
      sortedAttractions.sort((a, b) =>
        b.attractionName.localeCompare(a.attractionName)
      );
      break;
    case 'ratingsAverage':
      sortedAttractions.sort(
        (a, b) => (a.ratingsAverage || 0) - (b.ratingsAverage || 0)
      );
      break;
    case '-ratingsAverage':
      sortedAttractions.sort(
        (a, b) => (b.ratingsAverage || 0) - (a.ratingsAverage || 0)
      );
      break;
    default:
      return sortedAttractions;
  }

  return sortedAttractions;
};

const isWithinDistance = (attraction, userLocation, maxDistance) =>
  isWithinDistanceKm(
    attraction?.location?.coordinates,
    userLocation,
    maxDistance
  );

export default function Attractions({
  initialAttractions,
  destinations = [],
  categories = [],
}) {
  const filterSections = useMemo(
    () => buildFilterSections(categories, destinations),
    [categories, destinations]
  );

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const resultsRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [attractions, setAttractions] = useState(initialAttractions);
  const [activeFilters, setActiveFilters] = useState({});
  const [activeSort, setActiveSort] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(1);

  const [userLocation, setUserLocation] = useState(null);
  const [isLocationSet, setIsLocationSet] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutView, setLayoutView] = useState('grid');
  const [urlReady, setUrlReady] = useState(false);
  const router = useRouter();

  // Deep-link from the homepage destination cards: /attractions?destination=<id>
  const destinationParam = router.query.destination;
  useEffect(() => {
    if (typeof destinationParam === 'string' && destinationParam) {
      setActiveFilters((current) => ({
        ...current,
        location: { [destinationParam]: true },
      }));
    }
  }, [destinationParam]);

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

  // Browser Back/Forward should restore the state encoded in the URL.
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

  const applyFiltersAndSort = useCallback((attractions, filters, sort) => {
    let filteredAttractions = [...attractions];

    // If no filters are active, show all attractions
    if (!hasActiveFilters(filters)) {
      return sort
        ? sortAttractions(filteredAttractions, sort)
        : filteredAttractions;
    }

    // Apply distance filter if active and user location exists
    if (
      filters.distance &&
      Object.entries(filters.distance).some(([_, isActive]) => isActive)
    ) {
      const activeDistance = Object.entries(filters.distance).find(
        ([_, isActive]) => isActive
      )?.[0];

      if (activeDistance && userLocation) {
        filteredAttractions = filteredAttractions.filter((attraction) =>
          isWithinDistance(attraction, userLocation, parseInt(activeDistance))
        );
      }
    }

    // Apply location filter if active
    if (filters.location && Object.values(filters.location).some((v) => v)) {
      filteredAttractions = filteredAttractions.filter((attraction) =>
        Object.entries(filters.location).some(
          ([destinationId, isActive]) =>
            isActive && attraction.destination?.id === destinationId
        )
      );
    }

    // Apply category filter if active
    if (filters.category && Object.values(filters.category).some((v) => v)) {
      filteredAttractions = filteredAttractions.filter((attraction) =>
        Object.entries(filters.category).some(
          ([category, isActive]) => isActive && attraction.category === category
        )
      );
    }

    // Apply rating filter if active
    if (filters.rating && Object.values(filters.rating).some((v) => v)) {
      filteredAttractions = filteredAttractions.filter((attraction) =>
        Object.entries(filters.rating).some(
          ([rating, isActive]) =>
            isActive &&
            (attraction.ratingsAverage || 0) >= parseInt(rating)
        )
      );
    }

    // Apply sorting if active
    if (sort) {
      return sortAttractions(filteredAttractions, sort);
    }

    return filteredAttractions;
  }, [userLocation]);

  const getUserLocation = () => {
    setIsLoading(true);
    setLocationError(null);

    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) {
        setLocationError('Geolocation is not supported by your browser');
        setIsLocationSet(false);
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
          setIsLocationSet(false);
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
      if (sectionId === 'distance' && checked && !userLocation) {
        const location = await getUserLocation();
        if (!location) return;
      }

      // The effect below recomputes the visible list from `initialAttractions`
      // using every active filter, including the haversine distance check.
      setActiveFilters((current) => ({
        ...current,
        [sectionId]:
          sectionId === 'distance'
            ? { [value]: checked }
            : { ...current[sectionId], [value]: checked },
      }));
    } catch (error) {
      console.error('Error applying filters:', error);
      setLocationError('Failed to apply filters. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSort = (sortValue) => {
    setIsLoading(true);

    // Toggle sort off if clicking the same sort option
    const newSortValue = sortValue === activeSort ? '' : sortValue;
    setActiveSort(newSortValue);

    const sortedResults = applyFiltersAndSort(
      initialAttractions,
      activeFilters,
      newSortValue
    );
    setAttractions(sortedResults);
    setIsLoading(false);
  };

  const clearAllFilters = () => {
    setIsLoading(true);
    try {
      setActiveFilters({
        location: {},
        category: {},
        rating: {},
        distance: {},
      });
      setActiveSort('');
      setSearchQuery('');
      setLocationError(null);
      setAttractions(initialAttractions);
      setCurrentPage(1);
    } finally {
      setIsLoading(false);
    }
  };

  const itemsPerPage = 9;
  const paginateResults = (items, page) => {
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return items.slice(start, end);
  };

  const handleSearch = (value) => {
    setSearchQuery(value);
    setCurrentPage(1); // Reset to first page when searching
  };

  useEffect(() => {
    let results = [...initialAttractions];

    // Apply search filter first
    if (searchQuery) {
      results = results.filter((attraction) => {
        const searchStr = searchQuery.toLowerCase();
        return (
          (attraction.attractionName || '').toLowerCase().includes(searchStr) ||
          (attraction.description || '').toLowerCase().includes(searchStr) ||
          (attraction.category || '').toLowerCase().includes(searchStr) ||
          (attraction.destination?.name || '')
            .toLowerCase()
            .includes(searchStr)
        );
      });
    }

    // Then apply other filters and sort
    results = applyFiltersAndSort(results, activeFilters, activeSort);

    setAttractions(results);
  }, [
    searchQuery,
    activeFilters,
    activeSort,
    initialAttractions,
    userLocation,
    applyFiltersAndSort,
  ]);

  useEffect(() => {
    const pages = Math.max(1, Math.ceil(attractions.length / itemsPerPage));
    setTotalPages(pages);
    setCurrentPage((page) => Math.min(page, pages));
  }, [attractions]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const displayedAttractions = paginateResults(attractions, currentPage);

  const selectedFilters = getSelectedFilters(activeFilters, filterSections);

  return (
    <Layout>
      <Seo
        title="Attractions"
        description="Browse Zimbabwe's national parks, waterfalls, heritage sites and natural wonders, with maps, ratings and nearby tours."
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-white">
          <div className="wrap pb-10 pt-10 sm:pt-14">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <div>
                <p className="eyebrow">Explore</p>
                <h1 className="display-sm mt-4 max-w-3xl">Attractions in Zimbabwe.</h1>
              </div>
              <p className="pb-1 text-sm text-ink-muted" aria-live="polite">
                {attractions.length} {attractions.length === 1 ? 'place' : 'places'}
              </p>
            </div>
            <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
              Waterfalls, wildlife areas, granite hills and stone cities — the
              places that make Zimbabwe unlike anywhere else.
            </p>

            <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center">
              <SearchBar
                query={searchQuery}
                onSearch={(value) => {
                  setSearchQuery(value);
                  setCurrentPage(1);
                }}
                onClear={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="w-full sm:max-w-md"
                placeholder="Search by name, region or type…"
                label="Search attractions"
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

            <section ref={resultsRef} aria-labelledby="attractions-heading" className="scroll-mt-24">
              <h2 id="attractions-heading" className="sr-only">
                Attractions
              </h2>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebe8e1] pb-4">
                <p className="text-sm text-ink-muted" aria-live="polite">
                  Showing{' '}
                  <span className="font-medium text-ink">
                    {displayedAttractions.length}
                  </span>{' '}
                  of {attractions.length}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLayoutView(layoutView === 'grid' ? 'list' : 'grid')
                    }
                    className="icon-btn hidden h-9 w-9 sm:inline-flex"
                    aria-label={
                      layoutView === 'grid'
                        ? 'Switch to list view'
                        : 'Switch to grid view'
                    }
                  >
                    {layoutView === 'grid' ? (
                      <Bars3BottomLeftIcon className="h-4 w-4" />
                    ) : (
                      <Squares2X2Icon className="h-4 w-4" />
                    )}
                  </button>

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
                      <Menu.Items className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-[#ebe8e1] bg-white p-1.5 shadow-soft focus:outline-none">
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
                        onClick={() => setSearchQuery('')}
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
                <AnimatePresence mode="wait">
                  {isLoading ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex min-h-[360px] items-center justify-center"
                    >
                      <span className="h-10 w-10 animate-spin rounded-full border-2 border-ink border-t-transparent" />
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className={classNames(
                        'relative z-10',
                        layoutView === 'grid'
                          ? 'grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3'
                          : 'space-y-4'
                      )}
                    >
                      {displayedAttractions.map((attraction) => (
                        <motion.div
                          key={attraction.id}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                        >
                          <AttractionCard
                            attraction={attraction}
                            userLocation={userLocation}
                            viewType={layoutView}
                          />
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {displayedAttractions.length === 0 && !isLoading && (
                  <div className="rounded-2xl border border-dashed border-[#dcd8d0] bg-[#fbfaf7] px-6 py-16 text-center">
                    <MagnifyingGlassIcon className="mx-auto h-8 w-8 text-ink-muted" aria-hidden="true" />
                    <h3 className="mt-4 text-xl font-semibold text-ink">
                      No attractions found
                    </h3>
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

                {totalPages > 1 && (
                  <div className="mt-14 flex justify-center">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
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
        resultCount={attractions.length}
      />
    </Layout>
  );
}
