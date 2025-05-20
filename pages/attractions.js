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
  ViewListIcon,
  SearchIcon,
} from '@heroicons/react/solid';
import Layout from '../components/common/Layout/layout';
import { loadDestinations, loadAttraction } from '../lib/data';
import Pagination from '../components/Pagination';
import AttractionCard from '../components/attractions/AttractionCard';
import SearchBar from '../components/common/SearchBar';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import TabNavigation from '../components/common/TabNav';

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

const filters = [
  {
    id: 'category',
    name: 'Category',
    // type: 'radio',
    options: [
      // { value: 'all', label: 'All Categories', checked: true }, // Add an "All" option
      { value: 'National Parks', label: 'National Parks', checked: false },
      { value: 'Water Falls', label: 'Water Falls', checked: false },
    ],
  },
  {
    id: 'location',
    name: 'Region',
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
      { value: '25', label: 'Within 25 km', checked: false },
      { value: '50', label: 'Within 50 km', checked: false },
      { value: '100', label: 'Within 100 km', checked: false },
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
  const [isLocationSet, setIsLocationSet] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutView, setLayoutView] = useState('grid');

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
                `https://api-tourism.onrender.com/v1/attractions/attractions-within/${activeDistance}/center/${location.lat},${location.lng}/unit/km`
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
            setIsLocationSet(false); // Reset on error
          } finally {
            setIsLoading(false); // Hide loading state
          }
        },
        (error) => {
          console.error('Geolocation error:', error);
          setLocationError(
            error.code === 1
              ? 'Location access denied. Please enable location services.'
              : 'Unable to get your location. Please try again.'
          );
          setIsLocationSet(false); // Reset on error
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
      setIsLocationSet(false); // Reset if not supported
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
            `https://api-tourism.onrender.com/v1/attractions/attractions-within/${value}/center/${userLocation.lat},${userLocation.lng}/unit/km`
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
              `https://api-tourism.onrender.com/v1/attractions-within/${activeDistance}/center/${userLocation.lat},${userLocation.lng}/unit/km`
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
    <Layout isTransparent={true}>
      <Head>
        <title>Attractions | Visit Zimbabwe</title>
      </Head>
      <div className="relative bg-neutral-900">
        {/* Hero Background */}
        <div className="relative h-[40vh] lg:h-[50vh]">
          <div className="absolute inset-0 overflow-hidden">
            <Image
              src="/images/attractions-hero.jpg"
              alt="Zimbabwe Attractions"
              layout="fill"
              objectFit="cover"
              quality={100}
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-neutral-900" />
          </div>

          <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-center h-full text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">
                Discover Zimbabwe&apos;s Attractions
              </h1>
              <p className="text-xl text-gray-200 max-w-2xl mx-auto">
                From majestic waterfalls to pristine national parks, explore the
                natural wonders and cultural heritage sites.
              </p>
            </div>
          </div>
        </div>
      </div>
      <div>
        <div className=" px-4 py-10 sm:px-6 lg:py-14 mx-auto">
          {/* Sticky Search Container */}
          <div className="sticky top-16 z-40 transition-all duration-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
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
                className="max-w-2xl mx-auto transform transition-all duration-200 hover:scale-[1.01]"
                placeholder="Search attractions by name, category, or location..."
              />
            </div>
          </div>
          {/* Other top attractions grid */}
          <div className="">
            <div>
              {/* Mobile filter dialog */}
              <Transition.Root show={mobileFiltersOpen} as={Fragment}>
                <Dialog
                  as="div"
                  className="fixed inset-0 z-50 lg:hidden"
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
                    <div className="fixed inset-0 bg-black bg-opacity-75 backdrop-blur-sm" />
                  </Transition.Child>

                  <div className="fixed inset-0 z-40 flex">
                    <Transition.Child
                      as={Fragment}
                      enter="transition ease-in-out duration-300 transform"
                      enterFrom="translate-x-full"
                      enterTo="translate-x-0"
                      leave="transition ease-in-out duration-300 transform"
                      leaveFrom="translate-x-0"
                      leaveTo="translate-x-full"
                    >
                      <Dialog.Panel className="relative ml-auto flex h-full w-full max-w-xs flex-col overflow-y-auto bg-neutral-900/95 backdrop-blur-sm py-4 pb-6 shadow-xl">
                        <div className="flex items-center justify-between px-4 mb-4">
                          <Dialog.Title className="text-lg font-medium text-white">
                            Filters
                          </Dialog.Title>
                          <button
                            type="button"
                            className="-mr-2 flex h-10 w-10 items-center justify-center rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                            onClick={() => setMobileFiltersOpen(false)}
                          >
                            <XIcon
                              className="h-6 w-6 text-gray-400"
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {/* Active Filters */}
                        {(hasActiveFilters(activeFilters) ||
                          activeSort ||
                          searchQuery) && (
                            <div className="px-4 mb-4">
                              <button
                                onClick={clearAllFilters}
                                className="w-full flex items-center justify-center px-3 py-2 text-sm bg-neutral-700 hover:bg-neutral-600 
                         text-gray-200 rounded-lg transition-colors gap-2"
                              >
                                <XIcon className="h-4 w-4" />
                                Clear all
                              </button>
                            </div>
                          )}

                        <div className="mt-2 border-t border-gray-800">
                          {filters.map((section) => (
                            <Disclosure
                              as="div"
                              key={section.id}
                              className="border-b border-gray-800 px-4 py-6"
                              defaultOpen={false}
                            >
                              {({ open }) => (
                                <>
                                  <Disclosure.Button className="flex w-full items-center justify-between text-gray-400 hover:text-gray-200">
                                    <span className="text-base font-medium text-white">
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

                                  <Disclosure.Panel className="pt-6">
                                    <div className="space-y-6">
                                      {section.options.map((option) => (
                                        <div
                                          key={option.value}
                                          className="flex items-center"
                                        >
                                          <input
                                            type={
                                              section.type === 'radio'
                                                ? 'radio'
                                                : 'checkbox'
                                            }
                                            defaultChecked={option.checked}
                                            onChange={(e) =>
                                              handleFilterChange(
                                                section.id,
                                                option.value,
                                                e.target.checked
                                              )
                                            }
                                            className="h-5 w-5 rounded border-gray-700 text-yellow-500 focus:ring-yellow-500"
                                          />
                                          <label className="ml-3 text-base text-gray-300">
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
                        </div>
                      </Dialog.Panel>
                    </Transition.Child>
                  </div>
                </Dialog>
              </Transition.Root>

              <main className="mx-auto max-w-8xl px-4 sm:px-6 lg:px-8">
                <section
                  aria-labelledby="attractions-heading"
                  className="pt-6 pb-24"
                >
                  <h2 id="attractions-heading" className="sr-only">
                    Attractions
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
                                      value={option.value}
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

                    {/* Attractions grid */}
                    <div className="lg:col-span-3 space-y-8">
                      <div className="flex flex-col gap-4 bg-neutral-800/50 backdrop-blur-sm rounded-xl p-4 relative z-20">
                        {/* Mobile Toolbar */}
                        <div className="flex flex-wrap items-center justify-between gap-4 lg:hidden">
                          {/* Location and Active Filters - Full width on mobile */}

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
                              {attractions.length}{' '}
                              {attractions.length === 1
                                ? 'attraction'
                                : 'attractions'}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <button
                              onClick={() =>
                                setLayoutView(
                                  layoutView === 'grid' ? 'list' : 'grid'
                                )
                              }
                              className="p-2 text-gray-400 hover:text-yellow-500 transition-colors"
                            >
                              {layoutView === 'grid' ? (
                                <ViewListIcon className="h-5 w-5" />
                              ) : (
                                <ViewGridIcon className="h-5 w-5" />
                              )}
                            </button>

                            <Menu as="div" className="relative">
                              <Menu.Button
                                className={`group inline-flex justify-center px-3 py-1.5 text-sm rounded-lg
            ${activeSort ? 'text-yellow-500 bg-yellow-500/10' : 'text-gray-200'}
            transition-colors gap-1`}
                              >
                                <span className="sr-only sm:not-sr-only">
                                  Sort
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

                        {/* Desktop Toolbar - hidden on mobile */}
                        <div className="hidden lg:flex lg:items-center lg:justify-between py-2">
                          {/* Left side */}
                          <div className="flex flex-col gap-2 flex-1">
                            <div className="flex items-center gap-2">
                              {/* <ViewGridIcon className="h-5 w-5 text-yellow-500" /> */}
                              <span className="text-gray-200">
                                {attractions.length}{' '}
                                {attractions.length === 1
                                  ? 'attraction'
                                  : 'attractions'}{' '}
                                found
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

                              {/* Selected filters pills */}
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

                          {/* Right side */}
                          <div className="flex items-center gap-4">
                            {/* Show clear all button only if there are active filters */}
                            {(hasActiveFilters(activeFilters) ||
                              activeSort ||
                              searchQuery) && (
                                <button
                                  onClick={clearAllFilters}
                                  className="inline-flex items-center px-3 py-1.5 text-sm bg-neutral-700 hover:bg-neutral-600 
                 text-gray-200 rounded-lg transition-colors gap-2"
                                >
                                  <XIcon className="h-4 w-4" />
                                  Clear all
                                </button>
                              )}

                            {/* View toggle */}
                            <button
                              onClick={() =>
                                setLayoutView(
                                  layoutView === 'grid' ? 'list' : 'grid'
                                )
                              }
                              className="p-2 text-gray-400 hover:text-yellow-500 transition-colors"
                              title={`Switch to ${layoutView === 'grid' ? 'list' : 'grid'
                                } view`}
                            >
                              {layoutView === 'grid' ? (
                                <ViewListIcon className="h-5 w-5" />
                              ) : (
                                <ViewGridIcon className="h-5 w-5" />
                              )}
                            </button>

                            {/* Sort dropdown */}
                            <Menu as="div" className="relative">
                              <Menu.Button
                                className={`group inline-flex justify-center px-3 py-1.5 text-sm rounded-lg
          ${activeSort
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
                        {/* Location and Active Filters - Full width on mobile */}
                        <div className="flex flex-wrap gap-3">
                          {!isLocationSet && (
                            <button
                              type="button"
                              onClick={getUserLocation}
                              disabled={isLoading}
                              className={`text-sm flex items-center gap-2 ${isLoading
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
                          )}

                          {isLocationSet && locationError && (
                            <span className="text-sm text-red-500 flex items-center gap-2">
                              <XIcon className="h-5 w-5" />
                              {locationError}
                            </span>
                          )}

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
                      {/* Grid/List View */}
                      <AnimatePresence mode="wait">
                        {isLoading ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex justify-center items-center min-h-[400px]"
                          >
                            <div className="relative">
                              <div className="animate-spin rounded-full h-12 w-12 border-2 border-yellow-500 border-t-transparent" />
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="h-8 w-8 rounded-full bg-neutral-900" />
                              </div>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className={classNames(
                              'relative z-10',
                              layoutView === 'grid'
                                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                                : 'space-y-4' // Changed to vertical spacing for list view
                            )}
                          >
                            {displayedAttractions.map((attraction) => (
                              <motion.div
                                key={attraction._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={classNames(
                                  layoutView === 'list' &&
                                  'bg-neutral-800/50 backdrop-blur-sm rounded-xl overflow-hidden'
                                )}
                              >
                                <AttractionCard
                                  attraction={attraction}
                                  userLocation={userLocation}
                                  viewType={layoutView}
                                  className={classNames(
                                    layoutView === 'list' &&
                                    'flex flex-col md:flex-row md:h-48'
                                  )}
                                />
                              </motion.div>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                      {/* Add when no results are found */}
                      {displayedAttractions.length === 0 && !isLoading && (
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-center py-16"
                        >
                          <div className="bg-neutral-800/50 backdrop-blur-sm rounded-xl p-8 max-w-md mx-auto">
                            <SearchIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-gray-200 mb-2">
                              No attractions found
                            </h3>
                            <p className="text-gray-400 mb-6">
                              Try adjusting your search or filters to find what
                              you&apos;re looking for.
                            </p>
                            <button
                              onClick={clearAllFilters}
                              className="inline-flex items-center px-4 py-2 border border-yellow-500 rounded-lg text-yellow-500 hover:bg-yellow-500 hover:text-black transition-colors"
                            >
                              Clear all filters
                            </button>
                          </div>
                        </motion.div>
                      )}
                      {/* Enhanced Pagination */}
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
          {/* End Other top attractions grid */}
        </div>
      </div>
    </Layout>
  );
}
