import { Fragment, useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import { Dialog, Disclosure, Menu, Transition } from '@headlessui/react';
import { XIcon } from '@heroicons/react/outline';
import {
  StarIcon,
  ChevronDownIcon,
  FilterIcon,
  MinusSmIcon,
  PlusSmIcon,
  ViewGridIcon,
  LocationMarkerIcon,
} from '@heroicons/react/solid';
import Layout from '../components/common/Layout/layout';
import { loadDestinations, loadAttraction } from '../lib/data';
import Pagination from '../components/Page';
import AttractionCard from '../components/attractions/AttractionCard';
import SearchBar from '../components/common/SearchBar';

const sortOptions = [
  { name: 'Name', value: 'name', href: '?sortBy=name', current: false },
  {
    name: 'Category',
    value: 'category',
    href: '?sortBy=category',
    current: false,
  },
  {
    name: 'Rating: Low to High',
    value: 'ratingsAverage',
    href: '?sortBy=ratingsAverage',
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
    id: 'destination',
    name: 'Destination',
    options: [
      {
        value: 'Harare',
        label: 'Harare',
        checked: false,
      },
      {
        value: 'Bulawayo',
        label: 'Bulawayo',
        checked: false,
      },
      {
        value: 'Manicaland',
        label: 'Manicaland',
        checked: false,
      },
      {
        value: 'Mashonaland Central',
        label: 'Mashonaland Central',

        checked: false,
      },
      {
        value: 'Mashonaland East',
        label: 'Mashonaland East',
        checked: false,
      },
      {
        value: 'Mashonaland West',
        label: 'Mashonaland West',
        checked: false,
      },
      {
        value: 'Masvingo',
        label: 'Masvingo',
        checked: false,
      },
      {
        value: 'Matebeleland North',
        label: 'Matebeleland North',
        checked: false,
      },
      {
        value: 'Matebeleland South',
        label: 'Matebeleland South',
        checked: false,
      },
      {
        value: 'Midlands',
        label: 'Midlands',
        checked: false,
      },
    ],
  },
  {
    id: 'category',
    name: 'Category',
    options: [
      { value: 'National Parks', label: 'National Parks', checked: false },
      { value: 'Water Falls', label: 'Water Falls', checked: false },
    ],
  },
  {
    id: 'rating',
    name: 'Rating',
    options: [
      { value: '1', label: '1 Star', checked: false },
      { value: '2', label: '2 Stars', checked: false },
      { value: '3', label: '3 Stars', checked: false },
      { value: '4', label: '4 Stars', checked: false },
      { value: '5', label: '5 Stars', checked: false },
    ],
  },
  {
    id: 'distance',
    name: 'Distance',
    options: [
      { value: '10', label: 'Within 10 km', checked: false },
      { value: '25', label: 'Within 25 km', checked: false },
      { value: '50', label: 'Within 50 km', checked: false },
      { value: '100', label: 'Within 100 km', checked: false },
      { value: '1000', label: 'Within 1000 km', checked: false },
    ],
  },
];

export async function getStaticProps() {
  try {
    const allDestinations = await loadDestinations();
    const attractionsData = await loadAttraction();

    return {
      props: {
        destinations: allDestinations || [],
        initialAttractions: attractionsData.attractions || [],
        totalPages: attractionsData.totalPages || 1,
        currentPage: attractionsData.page || 1,
      },
      revalidate: 3600,
    };
  } catch (error) {
    console.error('Error in getStaticProps:', error);
    return {
      props: {
        destinations: [],
        initialAttractions: [],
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

export default function Attractions({ initialAttractions }) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [attractions, setAttractions] = useState(initialAttractions);
  const [activeFilters, setActiveFilters] = useState({});
  const [activeSort, setActiveSort] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const checkboxRefs = useRef(new Map());

  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  // const [displayedAttractions, setDisplayedAttractions] =
  // useState(initialAttractions);
  const [searchQuery, setSearchQuery] = useState('');

  const hasActiveFilters = (filters) => {
    return Object.values(filters).some((filterGroup) =>
      Object.values(filterGroup || {}).some((value) => value)
    );
  };

  const applyFiltersAndSort = (attractions, filters, sort) => {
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
          ([location, isActive]) =>
            isActive && attraction.destination.name === location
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
            Math.floor(attraction.ratingsAverage) === parseInt(rating)
        )
      );
    }

    // Apply sorting if active
    if (sort) {
      return sortAttractions(filteredAttractions, sort);
    }

    return filteredAttractions;
  };

  const sortAttractions = (attractions, sort) => {
    const sortedAttractions = [...attractions];

    switch (sort) {
      case 'name':
        sortedAttractions.sort((a, b) =>
          a.attractionName.localeCompare(b.attractionName)
        );
        break;
      case 'category':
        sortedAttractions.sort((a, b) => a.category.localeCompare(b.category));
        break;
      case 'ratingsAverage':
        sortedAttractions.sort((a, b) => a.ratingsAverage - b.ratingsAverage);
        break;
      case '-ratingsAverage':
        sortedAttractions.sort((a, b) => b.ratingsAverage - a.ratingsAverage);
        break;
      default:
        // If no sort is selected, return the original order
        return sortedAttractions;
    }

    return sortedAttractions;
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
                `${process.env.NEXT_PUBLIC_API_URL}/v1/attractions/attractions-within/${activeDistance}/center/${location.lat},${location.lng}/unit/km`
              );

              if (!response.ok)
                throw new Error('Failed to fetch nearby attractions');

              const data = await response.json();

              setAttractions(data.data.attractions || []);
            }
            setIsLoading(false);
          } catch (error) {
            console.error('Error fetching attractions:', error);
            setLocationError('Failed to fetch nearby attractions');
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

  const handleFilterChange = async (sectionId, value, checked) => {
    setIsLoading(true);

    try {
      if (sectionId === 'distance' && checked) {
        if (!userLocation) {
          await getUserLocation();
          return;
        }

        const newFilters = {
          ...activeFilters,
          distance: {
            [value]: checked,
          },
        };
        setActiveFilters(newFilters);

        // Clear other distance checkboxes
        filters
          .find((f) => f.id === 'distance')
          ?.options.forEach((option) => {
            if (option.value !== value) {
              const checkbox = checkboxRefs.current.get(
                `distance-${option.value}`
              );
              if (checkbox) checkbox.checked = false;
            }
          });

        try {
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/v1/attractions/attractions-within/${value}/center/${userLocation.lat},${userLocation.lng}/unit/km`
          );

          if (!response.ok) {
            throw new Error(`API responded with status: ${response.status}`);
          }

          const result = await response.json();
          console.log('API Response:', result); // For debugging

          if (result.status === 'success' && result.attraction) {
            // Apply any other active filters to the distance-filtered results
            const filteredResults = result.attraction.filter((attraction) =>
              applyNonDistanceFilters(attraction, newFilters)
            );
            setAttractions(filteredResults);
          } else {
            throw new Error('Invalid response format from API');
          }
        } catch (error) {
          console.error('Distance filter error:', error);
          setLocationError(
            'Failed to apply distance filter. Please try again.'
          );
        }
      } else {
        // Handle other filters
        const newFilters = {
          ...activeFilters,
          [sectionId]: {
            ...activeFilters[sectionId],
            [value]: checked,
          },
        };
        setActiveFilters(newFilters);

        // Apply all filters including any active distance filter
        if (
          newFilters.distance &&
          Object.keys(newFilters.distance).some((k) => newFilters.distance[k])
        ) {
          const activeDistance = Object.keys(newFilters.distance).find(
            (k) => newFilters.distance[k]
          );
          if (activeDistance && userLocation) {
            const response = await fetch(
              `http://localhost:3000/v1/attractions-within/${activeDistance}/center/${userLocation.lat},${userLocation.lng}/unit/km`
            );
            if (!response.ok)
              throw new Error('Failed to fetch nearby attractions');
            const data = await response.json();
            setAttractions(
              data.data.attractions.filter((attraction) =>
                applyNonDistanceFilters(attraction, newFilters)
              )
            );
          }
        } else {
          // Apply regular filters without distance
          const filteredResults = initialAttractions.filter((attraction) =>
            applyNonDistanceFilters(attraction, newFilters)
          );
          setAttractions(filteredResults);
        }
      }
    } catch (error) {
      console.error('Error applying filters:', error);
      setLocationError('Failed to apply filters. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const applyNonDistanceFilters = (attraction, filters) => {
    // Location filter
    if (filters.location && Object.values(filters.location).some((v) => v)) {
      if (
        !Object.entries(filters.location).some(
          ([location, isActive]) =>
            isActive && attraction.destination.name === location
        )
      ) {
        return false;
      }
    }

    // Category filter
    if (filters.category && Object.values(filters.category).some((v) => v)) {
      if (
        !Object.entries(filters.category).some(
          ([category, isActive]) => isActive && attraction.category === category
        )
      ) {
        return false;
      }
    }

    // Rating filter
    if (filters.rating && Object.values(filters.rating).some((v) => v)) {
      if (
        !Object.entries(filters.rating).some(
          ([rating, isActive]) =>
            isActive &&
            Math.floor(attraction.ratingsAverage) === parseInt(rating)
        )
      ) {
        return false;
      }
    }

    return true;
  };

  const isWithinDistance = (attraction, userLocation, maxDistance) => {
    if (!attraction.location || !userLocation) return false;

    const R = 6371; // Earth's radius in km
    const lat1 = (userLocation.lat * Math.PI) / 180;
    const lat2 = (attraction.location.coordinates[1] * Math.PI) / 180;
    const lon1 = (userLocation.lng * Math.PI) / 180;
    const lon2 = (attraction.location.coordinates[0] * Math.PI) / 180;

    const dLat = lat2 - lat1;
    const dLon = lon2 - lon1;

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return distance <= maxDistance;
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
      setAttractions(initialAttractions);
      setCurrentPage(1);

      // Clear all checkboxes
      checkboxRefs.current.forEach((checkbox) => {
        if (checkbox) checkbox.checked = false;
      });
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
          attraction.attractionName.toLowerCase().includes(searchStr) ||
          attraction.description.toLowerCase().includes(searchStr) ||
          attraction.category.toLowerCase().includes(searchStr) ||
          attraction.destination.name.toLowerCase().includes(searchStr)
        );
      });
    }

    // Then apply other filters and sort
    results = applyFiltersAndSort(results, activeFilters, activeSort);

    setAttractions(results);
  }, [searchQuery, activeFilters, activeSort, initialAttractions]);

  useEffect(() => {
    const totalPages = Math.ceil(attractions.length / itemsPerPage);
    setTotalPages(Math.max(1, totalPages));
  }, [attractions]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const displayedAttractions = paginateResults(attractions, currentPage);

  return (
    <Layout>
      <Head>
        <title>Attractions | Visit Zimbabwe</title>
      </Head>
      <div>
        {/* <!-- Title --> */}
        <div class="mx-auto max-w-2xl mb-8 lg:mb-14 text-center">
          <h1 className="text-3xl leading-tight font-bold md:text-4xl md:leading-tight lg:text-5xl lg:leading-relaxed bg-clip-text bg-gradient-to-r from-red-600 to-green-700 via-yellow-500 text-gray-200/60">
            <span className="underline underline-offset-[16px] decoration-yellow-100">
              Attractions
            </span>{' '}
          </h1>
          <p class="mt-3 text-gray-800 dark:text-gray-200">
            Available tourist attractions{' '}
          </p>
        </div>
        {/* <!-- End Title --> */}
        <div className=" px-4 py-10 sm:px-6 lg:py-14 mx-auto">
          {/* Other top attractions grid */}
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
                    Attractions{' '}
                    {attractions.length > 0 && `(${attractions.length})`}
                  </h1>
                  <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                    <SearchBar
                      onSearch={handleSearch}
                      className="w-full sm:w-64 lg:w-80"
                    />

                    <div className="flex items-center gap-x-4 w-full">
                      {(hasActiveFilters(activeFilters) ||
                        activeSort ||
                        searchQuery) && (
                        <button
                          onClick={clearAllFilters}
                          className="text-sm text-gray-200 hover:text-gray-400"
                        >
                          Clear all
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

                      <Menu
                        as="div"
                        className="relative inline-block text-left"
                      >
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
                </div>

                <section
                  aria-labelledby="attractions-heading"
                  className="pt-6 pb-24"
                >
                  <h2 id="attractions-heading" className="sr-only">
                    Attractions
                  </h2>

                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-x-8 gap-y-10">
                    {/* Filters */}
                    <form className="hidden lg:block">
                      <h3 className="sr-only">Filters</h3>
                      <h3 className="text-gray-100 border-b-2 border-b-gray-800 pb-2">
                        Filter by:
                      </h3>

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

                    {/* Attractions grid */}
                    {/* Attractions grid */}
                    <div className="lg:col-span-3">
                      <div className="mx-auto py-4 px-4 sm:py-4 sm:px-2 lg:max-w-[85rem] lg:px-8">
                        {isLoading ? (
                          <div className="flex justify-center items-center min-h-[400px]">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-300"></div>
                          </div>
                        ) : displayedAttractions &&
                          displayedAttractions.length > 0 ? (
                          <>
                            <div className="mx-auto container px-2 xl:px-0">
                              <div className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 lg:gap-x-8">
                                {displayedAttractions.map((attraction) => (
                                  <AttractionCard
                                    key={attraction._id}
                                    attraction={attraction}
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
                            No attractions found
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              </main>
            </div>
          </div>
          {/* End Other top attractions grid */}
        </div>
      </div>
    </Layout>
  );
}
