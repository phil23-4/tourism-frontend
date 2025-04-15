import { Fragment, useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import {
  FilterIcon,
  ChevronDownIcon,
  MinusSmIcon,
  PlusSmIcon,
  LocationMarkerIcon,
  XIcon,
  SearchIcon,
  ViewGridIcon,
  ViewListIcon,
} from '@heroicons/react/solid';
import { Dialog, Disclosure, Menu, Transition } from '@headlessui/react';
import Layout from '../components/common/Layout/layout';
import { loadTours } from '../lib/data';
import Pagination from '../components/Pagination';
import SearchBar from '../components/common/SearchBar';
import TourCard from '../components/tours/TourCards';

const sortOptions = [
  { name: 'Name', value: 'name', href: '?sortBy=name', current: false },
  {
    name: 'Duration: Short to Long',
    value: 'duration',
    href: '?sortBy=duration',
    current: false,
  },
  {
    name: 'Duration: Long to Short',
    value: '-duration',
    href: '?sortBy=-duration',
    current: false,
  },
  {
    name: 'Price: Low to High',
    value: 'price',
    href: '?sortBy=price',
    current: false,
  },
  {
    name: 'Price: High to Low',
    value: '-price',
    href: '?sortBy=-price',
    current: false,
  },
  {
    name: 'Rating: High to Low',
    value: '-ratingsAverage',
    href: '?sortBy=-ratingsAverage',
    current: false,
  },
];

const filters = [
  {
    id: 'type',
    name: 'Tour Type',
    options: [
      { value: 'wildlife', label: 'Wildlife Safari', checked: false },
      { value: 'cultural', label: 'Cultural Tour', checked: false },
      { value: 'adventure', label: 'Adventure', checked: false },
      { value: 'photography', label: 'Photography', checked: false },
    ],
  },
  {
    id: 'duration',
    name: 'Duration',
    options: [
      { value: '1-3', label: '1-3 Days', checked: false },
      { value: '4-7', label: '4-7 Days', checked: false },
      { value: '8-14', label: '8-14 Days', checked: false },
      { value: '15+', label: '15+ Days', checked: false },
    ],
  },
  {
    id: 'price',
    name: 'Price Range',
    options: [
      { value: '0-1000', label: 'Under $1,000', checked: false },
      { value: '1000-2500', label: '$1,000 - $2,500', checked: false },
      { value: '2500-5000', label: '$2,500 - $5,000', checked: false },
      { value: '5000+', label: '$5,000+', checked: false },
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
    const { tours, totalPages } = await loadTours();
    return {
      props: {
        initialTours: tours,
        totalPages,
        currentPage: 1, // Add this
      },
      revalidate: 3600,
    };
  } catch (error) {
    console.error('Error loading tours:', error);
    return {
      props: {
        initialTours: [],
        totalPages: 1,
        currentPage: 1,
      },
      revalidate: 3600,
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

export default function Tours({ initialTours, totalPages = 1 }) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [tours, setTours] = useState(initialTours);
  const [activeFilters, setActiveFilters] = useState({});
  const [activeSort, setActiveSort] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const checkboxRefs = useRef(new Map());
  const [displayedTours, setDisplayedTours] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLocationSet, setIsLocationSet] = useState(false);

  const hasActiveFilters = (filters) => {
    return Object.values(filters).some((filterGroup) =>
      Object.values(filterGroup || {}).some((value) => value)
    );
  };

  const getUserLocation = () => {
    setIsLoading(true); // Show loading state while getting location
    setLocationError(null); // Clear any previous errors

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const location = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            };
            setUserLocation(location);
            setIsLocationSet(true);

            // If there's an active distance filter, apply it immediately
            const activeDistance = Object.entries(
              activeFilters.distance || {}
            ).find(([_, isActive]) => isActive)?.[0];

            if (activeDistance) {
              const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/v1/tours/tours-within/${activeDistance}/center/${location.lat},${location.lng}/unit/km`
              );

              if (!response.ok) throw new Error('Failed to fetch nearby tours');

              const data = await response.json();
              console.log(data);

              setTours(data.data.tours || []);
            }
            setIsLoading(false);
          } catch (error) {
            console.error('Error fetching tours:', error);
            setLocationError('Failed to fetch nearby tours');
            setIsLoading(false);
          }
        },
        (error) => {
          console.error('Geolocation error:', error);
          setLocationError(
            error.code === 1
              ? 'Location access denied. Please enable location services.'
              : 'Unable to get your location. Please try again.'
          );
          setIsLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0,
        }
      );
    } else {
      setLocationError('Geolocation is not supported by your browser');
      setIsLoading(false);
    }
  };

  const handleFilterChange = (sectionId, value, checked) => {
    setIsLoading(true);
    const newFilters = {
      ...activeFilters,
      [sectionId]: {
        ...activeFilters[sectionId],
        [value]: checked,
      },
    };
    setActiveFilters(newFilters);

    const filteredResults = applyFiltersAndSort(
      initialTours,
      newFilters,
      activeSort
    );
    setTours(filteredResults);
    setIsLoading(false);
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

      // Clear all checkboxes using the refs
      checkboxRefs.current.forEach((checkbox) => {
        if (checkbox) {
          checkbox.checked = false;
        }
      });

      // Reset pagination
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

  const applyFiltersAndSort = (tours, filters, sort) => {
    let filteredTours = [...tours];

    // Apply filters
    Object.entries(filters).forEach(([filterType, activeValues]) => {
      if (Object.values(activeValues).some((v) => v)) {
        filteredTours = filteredTours.filter((tour) => {
          switch (filterType) {
            case 'type':
              return Object.entries(activeValues).some(
                ([value, isActive]) => isActive && tour.type === value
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
                return max
                  ? tour.price >= min && tour.price <= max
                  : tour.price >= min;
              });
            case 'distance':
              if (!userLocation) return true;
              return Object.entries(activeValues).some(
                ([distance, isActive]) => {
                  if (!isActive) return false;
                  const maxDistance = parseInt(distance);
                  return (
                    calculateDistance(
                      userLocation.lat,
                      userLocation.lng,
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
    if (searchQuery) {
      filteredTours = filteredTours.filter(
        (tour) =>
          tour.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          tour.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (tour.location.address &&
            tour.location.address
              .toLowerCase()
              .includes(searchQuery.toLowerCase()))
      );
    }

    // Apply sorting
    if (sort) {
      const [field, order] = sort.startsWith('-')
        ? [sort.slice(1), 'desc']
        : [sort, 'asc'];
      filteredTours.sort((a, b) => {
        const compareValue = order === 'asc' ? 1 : -1;
        return a[field] > b[field] ? compareValue : -compareValue;
      });
    }

    return filteredTours;
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    const paginatedResults = paginateResults(tours, page);
    setDisplayedTours(paginatedResults);
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCurrentPage(1);

    const filteredResults = tours.filter(
      (tour) =>
        tour.name.toLowerCase().includes(query.toLowerCase()) ||
        tour.description.toLowerCase().includes(query.toLowerCase()) ||
        (tour.location.address &&
          tour.location.address.toLowerCase().includes(query.toLowerCase()))
    );

    setDisplayedTours(filteredResults);
  };

  useEffect(() => {
    const paginatedResults = paginateResults(tours, currentPage);
    setDisplayedTours(paginatedResults);
  }, [tours, currentPage]);

  return (
    <Layout isTransparent>
      <Head>
        <title>Tours | Visit Zimbabwe</title>
      </Head>
      <div className="relative bg-neutral-900">
        <div className="relative h-[200px] md:h-[250px] lg:h-[300px] xl:h-[350px]  overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <Image
              src="/images/big_five.png"
              alt="Zimbabwe Tours"
              layout="fill"
              objectFit="cover"
              quality={100}
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-neutral-900" />
          </div>

          <div className="relative h-full my-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-center h-full text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">
                Discover Zimbabwean Tours
              </h1>
              <p className="text-xl text-gray-200 max-w-2xl mx-auto">
                Experience the best guided tours and safaris across
                Zimbabwe&apos;s most beautiful destinations
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className=" px-4 py-10 sm:px-6 lg:py-14 mx-auto">
        {/* Sticky Search Container */}
        <div className="sticky top-16 z-40 transition-all duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <SearchBar
              query={searchQuery}
              onSearch={handleSearch}
              onClear={() => {
                setSearchQuery('');
                setTours(initialTours);
              }}
              className="max-w-2xl mx-auto transform transition-all duration-200 hover:scale-[1.01]"
              placeholder="Search tours by name, description, or location..."
            />
          </div>
        </div>
        {/* Other top tours grid */}
        <div className="">
          <div>
            {/* Mobile filter dialog */}
            <Transition.Root show={mobileFiltersOpen} as={Fragment}>
              <Dialog
                as="div"
                className="fixed inset-0 z-50 lg:hidden overflow-hidden"
                onClose={setMobileFiltersOpen}
              >
                <Transition.Child
                  as={Fragment}
                  enter="transition-opacity ease-linear duration-300"
                  enterFrom="opacity-0"
                  enterTo="opacity-100"
                  leave="transition-opacity ease-linear duration-300"
                  leaveFrom="opacity-100"
                  leaveTo="opacity-0"
                >
                  <div className="fixed inset-0 bg-black bg-opacity-25" />
                </Transition.Child>

                <div className="fixed inset-0 flex z-40">
                  <Transition.Child
                    as={Fragment}
                    enter="transition ease-in-out duration-300 transform"
                    enterFrom="translate-x-full"
                    enterTo="translate-x-0"
                    leave="transition ease-in-out duration-300 transform"
                    leaveFrom="translate-x-0"
                    leaveTo="translate-x-full"
                  >
                    <Dialog.Panel
                      className="ml-auto relative max-w-xs w-full h-full bg-gray-900/95 shadow-xl py-4 pb-12 flex flex-col overflow-y-auto"
                      onTouchStart={(e) => e.stopPropagation()}
                      onTouchMove={(e) => e.stopPropagation()}
                    >
                      <div className="px-4 flex items-center justify-between">
                        <h2 className="text-lg font-medium text-gray-100">
                          Filters
                        </h2>
                        <button
                          type="button"
                          className="-mr-2 w-10 h-10  p-2 rounded-md flex items-center justify-center text-gray-200"
                          onClick={() => setMobileFiltersOpen(false)}
                        >
                          <span className="sr-only">Close menu</span>
                          <XIcon className="h-6 w-6" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Filters */}
                      <form className="mt-4 border-t border-gray-200">
                        <h3 className="sr-only">Filters</h3>

                        {filters.map((section) => (
                          <Disclosure
                            as="div"
                            key={section.id}
                            className="border-t border-gray-200 px-4 py-6"
                          >
                            {({ open }) => (
                              <>
                                <h3 className="-mx-2 -my-3 flow-root">
                                  <Disclosure.Button className="px-2 py-3  w-full flex items-center justify-between text-gray-200 hover:text-gray-500">
                                    <span className="font-medium text-gray-100">
                                      {section.name}
                                    </span>
                                    <span className="ml-6 flex items-center">
                                      {open ? (
                                        <MinusSmIcon
                                          className="h-5 w-5"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <PlusSmIcon
                                          className="h-5 w-5"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </span>
                                  </Disclosure.Button>
                                </h3>
                                <Disclosure.Panel className="pt-6">
                                  <div className="space-y-6">
                                    {section.options.map(
                                      (option, optionIdx) => (
                                        <div
                                          key={option.value}
                                          className="flex items-center"
                                        >
                                          <input
                                            id={`filter-mobile-${section.id}-${optionIdx}`}
                                            name={`${section.id}[]`}
                                            defaultValue={option.value}
                                            type="checkbox"
                                            defaultChecked={option.checked}
                                            ref={(el) =>
                                              checkboxRefs.current.set(
                                                `${section.id}-${option.value}`,
                                                el
                                              )
                                            }
                                            onChange={(e) =>
                                              handleFilterChange(
                                                section.id,
                                                option.value,
                                                e.target.checked
                                              )
                                            }
                                            className="h-4 w-4 border-gray-300 rounded text-yellow-600 focus:ring-yellow-500"
                                          />
                                          <label
                                            htmlFor={`filter-mobile-${section.id}-${optionIdx}`}
                                            className="ml-3 min-w-0 flex-1 text-gray-500"
                                          >
                                            {option.label}
                                          </label>
                                        </div>
                                      )
                                    )}
                                  </div>
                                </Disclosure.Panel>
                              </>
                            )}
                          </Disclosure>
                        ))}
                      </form>
                    </Dialog.Panel>
                  </Transition.Child>
                </div>
              </Dialog>
            </Transition.Root>

            <main className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
              <section aria-labelledby="tours-heading" className="pt-6 pb-24">
                <h2 id="tours-heading" className="sr-only">
                  tours
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-x-8 gap-y-10">
                  {/* Filters */}
                  <form className="hidden lg:block bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 sticky top-24">
                    <h3 className="text-xl font-semibold text-gray-100 mb-6">
                      Filters
                    </h3>

                    {filters.map((section) => (
                      <Disclosure
                        as="div"
                        key={section.id}
                        className="border-b border-gray-700 py-4 last:border-0"
                        defaultOpen={true}
                      >
                        {({ open }) => (
                          <>
                            <Disclosure.Button className="flex w-full justify-between items-center">
                              <span className="text-gray-200 font-medium">
                                {section.name}
                              </span>
                              <span className="ml-6 flex items-center">
                                {open ? (
                                  <MinusSmIcon className="h-5 w-5 text-yellow-500" />
                                ) : (
                                  <PlusSmIcon className="h-5 w-5 text-yellow-500" />
                                )}
                              </span>
                            </Disclosure.Button>

                            <Disclosure.Panel className="pt-4 space-y-4">
                              {section.options.map((option, optionIdx) => (
                                <label
                                  key={option.value}
                                  className="flex items-center group cursor-pointer"
                                >
                                  <input
                                    id={`filter-${section.id}-${optionIdx}`}
                                    name={`${section.id}[]`}
                                    defaultValue={option.value}
                                    type="checkbox"
                                    defaultChecked={option.checked}
                                    ref={(el) =>
                                      checkboxRefs.current.set(
                                        `${section.id}-${option.value}`,
                                        el
                                      )
                                    }
                                    className="h-4 w-4 border-gray-500 text-yellow-500 focus:ring-yellow-500 rounded"
                                    onChange={(e) =>
                                      handleFilterChange(
                                        section.id,
                                        option.value,
                                        e.target.checked
                                      )
                                    }
                                  />
                                  <span className="ml-3 text-sm text-gray-300 group-hover:text-gray-100">
                                    {option.label}
                                  </span>
                                </label>
                              ))}
                            </Disclosure.Panel>
                          </>
                        )}
                      </Disclosure>
                    ))}
                  </form>

                  {/* Tours grid */}
                  <div className="lg:col-span-3 space-y-8">
                    {/* Toolbar */}
                    <div className="flex flex-col gap-4 bg-neutral-800/50 backdrop-blur-sm rounded-xl p-4 relative z-20">
                      {/* Mobile toolbar */}
                      <div className="flex flex-wrap items-center justify-between gap-4 lg:hidden">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="text-gray-200 hover:text-gray-400"
                            onClick={() => setMobileFiltersOpen(true)}
                          >
                            <FilterIcon
                              className="h-5 w-5"
                              aria-hidden="true"
                            />
                            <span className="sr-only">Filters</span>
                          </button>
                          <span className="text-sm text-gray-200">
                            {tours.length}{' '}
                            {tours.length === 1 ? 'tour' : 'tours'}
                          </span>
                        </div>

                        <Menu as="div" className="relative">
                          <Menu.Button
                            className={`group inline-flex justify-center px-3 py-1.5 text-sm rounded-lg
                              ${
                                activeSort
                                  ? 'text-yellow-500 bg-yellow-500/10'
                                  : 'text-gray-200'
                              }
                              transition-colors gap-1`}
                          >
                            <span className="sr-only sm:not-sr-only">Sort</span>
                            <ChevronDownIcon
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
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
                            <Menu.Items className="origin-top-right absolute right-0 mt-2 w-40 rounded-md bg-dark/90 shadow-2xl ring-1 ring-black ring-opacity-5 focus:outline-none">
                              <div className="py-1">
                                {sortOptions.map((option) => (
                                  <Menu.Item key={option.value}>
                                    {({ active }) => (
                                      <button
                                        onClick={() => handleSort(option.value)}
                                        className={classNames(
                                          option.value === activeSort
                                            ? 'font-medium text-gray-100'
                                            : 'text-gray-400',
                                          active ? 'bg-gray-600' : '',
                                          'block px-4 py-2 text-sm w-full text-left'
                                        )}
                                      >
                                        {option.name}
                                      </button>
                                    )}
                                  </Menu.Item>
                                ))}
                              </div>
                            </Menu.Items>
                          </Transition>
                        </Menu>
                      </div>

                      {/* Desktop toolbar */}
                      <div className="hidden lg:flex lg:items-center lg:justify-between py-2">
                        <div className="flex flex-col gap-2 flex-1">
                          <div className="flex items-center gap-2">
                            <ViewGridIcon className="h-5 w-5 text-yellow-500" />
                            <span className="text-gray-200">
                              {tours.length}{' '}
                              {tours.length === 1 ? 'tour' : 'tours'} found
                            </span>
                          </div>

                          {/* Active filters pills */}
                          <div className="flex flex-wrap gap-2">
                            {/* Search query pill */}
                            {searchQuery && (
                              <span className="inline-flex items-center px-2 py-1 rounded-lg text-sm bg-yellow-500/10 text-yellow-500">
                                Search: &quot;{searchQuery}&quot;
                                <button
                                  onClick={() => setSearchQuery('')}
                                  className="ml-1 hover:text-yellow-400"
                                >
                                  <XIcon className="h-4 w-4" />
                                </button>
                              </span>
                            )}
                            {/* Selected filters */}
                            {getSelectedFilters(activeFilters, filters).map(
                              (filter) => (
                                <span
                                  key={`${filter.sectionId}-${filter.value}`}
                                  className="inline-flex items-center px-2 py-1 rounded-lg text-sm bg-yellow-500/10 text-yellow-500"
                                >
                                  {filter.section}: {filter.label}
                                  <button
                                    onClick={() =>
                                      handleFilterChange(
                                        filter.sectionId,
                                        filter.value,
                                        false
                                      )
                                    }
                                    className="ml-1 hover:text-yellow-400"
                                    aria-label={`Remove ${filter.section} filter: ${filter.label}`}
                                  >
                                    <XIcon className="h-4 w-4" />
                                  </button>
                                </span>
                              )
                            )}

                            {/* Sort pill */}
                            {activeSort && (
                              <span className="inline-flex items-center px-2 py-1 rounded-lg text-sm bg-yellow-500/10 text-yellow-500">
                                Sort:{' '}
                                {
                                  sortOptions.find(
                                    (opt) => opt.value === activeSort
                                  )?.name
                                }
                                <button
                                  onClick={() => handleSort('')}
                                  className="ml-1 hover:text-yellow-400"
                                >
                                  <XIcon className="h-4 w-4" />
                                </button>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Right side controls */}
                        <div className="flex items-center gap-4">
                          {(hasActiveFilters(activeFilters) || activeSort) && (
                            <button
                              onClick={clearAllFilters}
                              className="inline-flex items-center px-3 py-1.5 text-sm bg-neutral-700 hover:bg-neutral-600 
                                       text-gray-200 rounded-lg transition-colors gap-2"
                            >
                              <XIcon className="h-4 w-4" />
                              Clear all filters
                            </button>
                          )}

                          <Menu as="div" className="relative">
                            <Menu.Button
                              className={`group inline-flex justify-center px-3 py-1.5 text-sm rounded-lg
                                   ${
                                     activeSort
                                       ? 'text-yellow-500 bg-yellow-500/10'
                                       : 'text-gray-200 hover:bg-neutral-700'
                                   }
                                   transition-colors gap-1`}
                            >
                              <span>
                                {activeSort
                                  ? sortOptions.find(
                                      (opt) => opt.value === activeSort
                                    )?.name
                                  : 'Sort by'}
                              </span>
                              <ChevronDownIcon
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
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
                              <Menu.Items className="absolute right-0 mt-2 w-56 rounded-lg bg-neutral-800 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-30">
                                <div className="py-1">
                                  {sortOptions.map((option) => (
                                    <Menu.Item key={option.value}>
                                      {({ active }) => (
                                        <button
                                          onClick={() =>
                                            handleSort(option.value)
                                          }
                                          className={classNames(
                                            option.value === activeSort
                                              ? 'text-yellow-500 bg-yellow-500/5'
                                              : 'text-gray-200',
                                            active ? 'bg-neutral-700' : '',
                                            'block w-full text-left px-4 py-2 text-sm'
                                          )}
                                        >
                                          {option.name}
                                        </button>
                                      )}
                                    </Menu.Item>
                                  ))}
                                </div>
                              </Menu.Items>
                            </Transition>
                          </Menu>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        {!isLocationSet ? (
                          <button
                            type="button"
                            onClick={getUserLocation}
                            disabled={isLoading}
                            className={`text-sm flex items-center gap-2 ${
                              isLoading
                                ? 'text-gray-400'
                                : 'text-gray-200 hover:text-gray-400'
                            }`}
                          >
                            {isLoading ? (
                              <div className="animate-spin h-5 w-5 border-2 border-gray-400 border-t-transparent rounded-full" />
                            ) : (
                              <LocationMarkerIcon className="h-5 w-5" />
                            )}
                            {isLoading
                              ? 'Getting location...'
                              : 'Use My Location'}
                          </button>
                        ) : locationError ? (
                          <span className="text-sm text-red-500 flex items-center gap-2">
                            <XIcon className="h-5 w-5" />
                            {locationError}
                          </span>
                        ) : null}

                        {(hasActiveFilters(activeFilters) ||
                          activeSort ||
                          searchQuery) && (
                          <button
                            onClick={clearAllFilters}
                            className="inline-flex lg:hidden items-center px-3 py-1 text-sm bg-neutral-700 hover:bg-neutral-600 
                text-gray-200 rounded-lg transition-colors gap-2"
                          >
                            <XIcon className="h-4 w-4" />
                            Clear all
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Tours grid */}
                    <div className="grid gap-6 relative z-10 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                      {isLoading ? (
                        <div className="col-span-full flex justify-center items-center min-h-[400px]">
                          <div className="relative">
                            <div className="animate-spin rounded-full h-12 w-12 border-2 border-yellow-500 border-t-transparent" />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="h-8 w-8 rounded-full bg-neutral-900" />
                            </div>
                          </div>
                        </div>
                      ) : displayedTours && displayedTours.length > 0 ? (
                        displayedTours.map((tour, index) => (
                          // <TourCard
                          //   key={tour._id}
                          //   tour={tour}
                          //   userLocation={userLocation}
                          // />
                          <TourCard
                            key={tour._id}
                            experience={tour}
                            index={index}
                          />
                        ))
                      ) : (
                        <div className="col-span-full text-center py-16">
                          <div className="bg-neutral-800/50 backdrop-blur-sm rounded-xl p-8 max-w-md mx-auto">
                            <SearchIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-gray-200 mb-2">
                              No tours found
                            </h3>
                            <p className="text-gray-400 mb-6">
                              Try adjusting your filters to find what
                              you&apos;re looking for.
                            </p>
                            <button
                              onClick={clearAllFilters}
                              className="inline-flex items-center px-4 py-2 border border-yellow-500 rounded-lg text-yellow-500 hover:bg-yellow-500 hover:text-black transition-colors"
                            >
                              Clear all filters
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Pagination */}
                    <div className="flex justify-center mt-12">
                      <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                        className="inline-flex shadow-lg bg-neutral-800/50 backdrop-blur-sm rounded-xl p-2"
                      />
                    </div>
                  </div>
                </div>
              </section>
            </main>
          </div>
        </div>
        {/* End Other top tours grid */}
      </div>{' '}
    </Layout>
  );
}
