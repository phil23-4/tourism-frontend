import { Fragment, useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import {
  FilterIcon,
  ChevronDownIcon,
  MinusSmIcon,
  PlusSmIcon,
  LocationMarkerIcon,
  XIcon,
} from '@heroicons/react/solid';
import { Dialog, Disclosure, Menu, Transition } from '@headlessui/react';
import Layout from '../components/common/Layout/layout';
import { loadTours } from '../lib/data';
import TourCard from '../components/tours/TourCard';
import Pagination from '../components/Pagination';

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
  // Add this with the other state declarations
  const [userLocation, setUserLocation] = useState(null);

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
    setActiveFilters({});
    setActiveSort('');
    setTours(initialTours);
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
            default:
              return true;
          }
        });
      }
    });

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

  // Add this inside the Tours component
  const handlePageChange = (page) => {
    setCurrentPage(page);
    const paginatedResults = paginateResults(tours, page);
    setDisplayedTours(paginatedResults);
  };

  // Add this inside the Tours component after the state declarations
  useEffect(() => {
    const paginatedResults = paginateResults(tours, currentPage);
    setDisplayedTours(paginatedResults);
  }, [tours, currentPage]);

  return (
    <Layout>
      <Head>
        <title>Tours | Visit Zimbabwe</title>
      </Head>
      <div className="mx-auto max-w-2xl mb-8 lg:mb-14 text-center">
        <h1 className="text-3xl leading-tight font-bold md:text-4xl md:leading-tight lg:text-5xl lg:leading-relaxed bg-clip-text bg-gradient-to-r from-red-600 to-green-700 via-yellow-500 text-gray-200/60">
          <span className="underline underline-offset-[16px] decoration-yellow-100">
            Tours
          </span>
        </h1>
        <p className="mt-3 text-gray-800 dark:text-gray-200">
          Discover Zimbabwe&apos;s finest tours and experiences
        </p>
      </div>
      <div className=" px-4 py-10 sm:px-6 lg:py-14 mx-auto">
        {/* Other top tours grid */}
        <div className="">
          <div>
            {/* Mobile filter dialog */}
            <Transition.Root show={mobileFiltersOpen} as={Fragment}>
              <Dialog
                as="div"
                className="fixed inset-0 z-50 lg:hidden overflow-hidden" // Updated z-index and positioning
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
                    {/* Updated mobile menu panel */}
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
              <div className="relative z-10 flex items-baseline justify-between pt-12 pb-6 border-b border-gray-200">
                <h1 className="text-sm lg:text-4xl font-bold tracking-tight text-gray-100">
                  Tours {tours.length > 0 && `(${tours.length})`}
                </h1>

                <div className="flex items-center gap-x-4">
                  {(hasActiveFilters(activeFilters) || activeSort) && (
                    <button
                      onClick={clearAllFilters}
                      className="text-sm text-gray-200 hover:text-gray-400"
                    >
                      Clear
                    </button>
                  )}

                  <button
                    type="button"
                    className="lg:hidden text-gray-200 hover:text-gray-400"
                    onClick={() => setMobileFiltersOpen(true)}
                  >
                    <span className="sr-only">Filters</span>
                    <FilterIcon className="h-5 w-5" aria-hidden="true" />
                  </button>

                  <Menu as="div" className="relative inline-block text-left">
                    <div>
                      <Menu.Button className="group inline-flex justify-center text-sm font-medium text-gray-200 hover:text-gray-400">
                        Sort
                        <ChevronDownIcon
                          className="flex-shrink-0 -mr-1 ml-1 h-5 w-5 text-gray-200 group-hover:text-gray-400"
                          aria-hidden="true"
                        />
                      </Menu.Button>
                    </div>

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

                  <button
                    type="button"
                    onClick={getUserLocation}
                    disabled={isLoading}
                    className={`text-sm ${
                      isLoading
                        ? 'text-gray-400'
                        : 'text-gray-200 hover:text-gray-400'
                    } flex items-center gap-2`}
                  >
                    {isLoading ? (
                      <div className="animate-spin h-5 w-5 border-2 border-gray-400 border-t-transparent rounded-full" />
                    ) : (
                      <LocationMarkerIcon className="h-5 w-5" />
                    )}
                    {isLoading ? 'Getting location...' : 'Use My Location'}
                  </button>

                  {locationError && (
                    <p className="text-red-500 text-sm absolute top-full left-0 mt-1 whitespace-nowrap">
                      {locationError}
                    </p>
                  )}

                  {/* ... rest of the toolbar buttons */}
                </div>
              </div>

              <section aria-labelledby="tours-heading" className="pt-6 pb-24">
                <h2 id="tours-heading" className="sr-only">
                  tours
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-x-8 gap-y-10">
                  {/* Filters */}
                  <form className="hidden lg:block">
                    <h3 className="sr-only">Filters</h3>

                    {filters.map((section) => (
                      <Disclosure
                        as="div"
                        key={section.id}
                        className="border-b border-gray-200 py-6"
                      >
                        {({ open }) => (
                          <>
                            <h3 className="-my-3 flow-root">
                              <Disclosure.Button className="py-3  w-full flex items-center justify-between text-sm text-gray-200 hover:text-gray-500">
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
                              <div className="space-y-4">
                                {section.options.map((option, optionIdx) => (
                                  <div
                                    key={option.value}
                                    className="flex items-center"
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
                                      htmlFor={`filter-${section.id}-${optionIdx}`}
                                      className="ml-3 text-sm text-gray-600"
                                    >
                                      {option.label}
                                    </label>
                                  </div>
                                ))}
                              </div>
                            </Disclosure.Panel>
                          </>
                        )}
                      </Disclosure>
                    ))}
                  </form>

                  {/* Tours grid */}
                  <div className="lg:col-span-3">
                    <div className="mx-auto py-4 px-4 sm:py-4 sm:px-2 lg:max-w-[85rem] lg:px-8">
                      {isLoading ? (
                        <div className="flex justify-center items-center min-h-[400px]">
                          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-300"></div>
                        </div>
                      ) : displayedTours && displayedTours.length > 0 ? (
                        <>
                          <div className="mx-auto container px-2 xl:px-0">
                            <div className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 lg:gap-x-8">
                              {displayedTours.map((tour) => (
                                <TourCard
                                  key={tour._id}
                                  tour={tour}
                                  userLocation={userLocation}
                                />
                              ))}
                            </div>

                            <Pagination
                              currentPage={currentPage}
                              totalPages={totalPages}
                              onPageChange={handlePageChange}
                            />
                          </div>
                        </>
                      ) : (
                        <p className="text-center text-gray-400">
                          No tours found
                        </p>
                      )}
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
