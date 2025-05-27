'use client';
import React, { useState, useRef, useEffect } from 'react';
import PropertyCard from './PropertyCard';
import ItemCard from './ItemCard';

export default function TabNavigation({
  tabs,
  tabIcons,
  selectedTab,
  setSelectedTab,
  spots,
}) {
  const [focusedTab, setFocusedTab] = useState(0);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);
  const [filteredSpots, setFilteredSpots] = useState(spots);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAtTop, setIsAtTop] = useState(true);
  const tabListRef = useRef(null);

  useEffect(() => {
    checkForScrollButtons();
    window.addEventListener('resize', checkForScrollButtons);
    return () => window.removeEventListener('resize', checkForScrollButtons);
  }, []);

  useEffect(() => {
    filterSpots();
  }, [selectedTab]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      setIsAtTop(scrollTop < 10);
      setIsScrolled(scrollTop > 100);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const filterSpots = () => {
    const selectedCategory = tabs[selectedTab].id;
    if (selectedCategory === 'all') {
      setFilteredSpots(spots);
    } else {
      const filtered = spots.filter(
        (spot) => spot.category === selectedCategory
      );
      setFilteredSpots(filtered);
    }
  };

  const checkForScrollButtons = () => {
    const tabList = tabListRef.current;
    if (tabList) {
      setShowLeftArrow(tabList.scrollLeft > 0);
      setShowRightArrow(
        tabList.scrollLeft < tabList.scrollWidth - tabList.clientWidth
      );
    }
  };

  const scroll = (direction) => {
    const tabList = tabListRef.current;
    if (tabList) {
      const scrollAmount = direction === 'left' ? -200 : 200;
      tabList.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(checkForScrollButtons, 100);
    }
  };

  return (
    <>
      <div
        id="Discover-Zim-header"
        className="header pointer-events-none fixed left-0 top-0 z-40 w-full opacity-100 scale-100 transition-all duration-1000"
      >
        <header className="px-6 xl:px-[90px] min-[1640px]:max-w-[1640px] relative mx-auto flex h-fit min-h-[4rem] w-full flex-wrap items-start justify-between  text-white transition-[height]">
          <div className="flex items-center">
            <div className='hidden group-has-[[data-back="true"]]/body:block mr-2'>
              <a
                className="btn btn-rounded btn-invert pointer-events-auto relative w-8 !bg-black/20 border-none "
                href="/?"
              >
                {/* <svg
                                    className="relative shrink-0 top-0 h-7 w-7"
                                    fill="currentColor"
                                    stroke="currentColor"
                                    viewBox="0 0 100 100"
                                >
                                    <use href="/assets/icon.svg?v=efccec7b10#icon-chevron-left"></use>
                                </svg> */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="relative shrink-0 top-0 h-7 w-7"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </a>
            </div>
            <a
              href="/"
              aria-label="Discover Zim logo"
              className="pointer-events-auto flex h-16 w-40 flex-none items-center"
            >
              <img
                src="/visit_zim_logo_white.png"
                alt="Discover Zim"
                className=' transition-[filter] duration-300 group-has-[[data-bg="light"]]/body:invert '
                width="90"
                height="40"
              />
            </a>
          </div>
          <div
            id="header-slot"
            className="relative flex items-center order-1 w-full flex-none sm:order-none sm:w-auto sm:flex-1 sm:justify-center"
          ></div>
          <div className="pointer-events-auto hidden h-16 w-28 flex-none items-center justify-end sm:w-fit lg:flex">
            <button
              aria-label="Navigation toggle"
              className="rounded-lg hover:after:bg-w-90015 h-8 w-8"
            >
              <img
                alt="User image"
                loading="lazy"
                width="28"
                height="28"
                decoding="async"
                data-nimg="1"
                className="animate-fade-in duration-300 rounded-full bg-white/20 grid place-items-center aspect-square object-cover"
                src="https://lh3.googleusercontent.com/a/ACg8ocINRrHdfi03M08nz5zXcI70iAU7tkk6AkliOTY9Aj5Om4RAgg=s96-c"
              />
            </button>
          </div>
        </header>
      </div>

      <main className="relative z-[1]">
        {/* Hero Section */}
        <section className="relative isolate w-full h-[25vh] md:h-[45vh] flex flex-col items-center justify-center">
          {/* Video Background */}
          <div className="absolute inset-0 -z-10">
            <video
              poster="/black.webp"
              className="absolute inset-0 w-full h-full object-cover"
              autoPlay
              loop
              muted
              playsInline
            >
              <source
                src="https://stream.mux.com/oafwnnA7cllYDpVtCSkWfgckVu71S021S/high.mp4"
                type="video/mp4"
              />
            </video>
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/80" />
          </div>

          {/* Hero Content */}
          <div className="relative z-10 max-w-[50rem] text-center px-4 mt-16">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-semibold mb-6 text-white">
              Find your happy place.
            </h1>
            <p className="text-base md:text-lg text-white/80 mb-8 max-w-2xl mx-auto px-4">
              Book a stay with inspiring views, hotel-grade amenities, dreamy
              beds, pristine cleaning and 24/7 concierge service.
            </p>
          </div>

          {/* Gradient Fade */}
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent" />
        </section>
        {/* Search and Navigation */}
        <div
          className={`
    sticky top-0 z-50 w-full
    transition-all duration-300 ease-in-out
    ${isAtTop ? 'bg-transparent' : 'bg-black/95 backdrop-blur-md shadow-lg'}
    ${isScrolled ? 'py-2' : 'py-4'}
`}
        >
          <div className="max-w-[2000px] mx-auto px-4 lg:px-8">
            {/* Search Bar */}
            <div
              className={`
            max-w-2xl mx-auto transition-all duration-300
            ${isScrolled ? 'transform scale-95' : ''}
        `}
            >
              <form className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="Search destinations..."
                    className={`
                            w-full rounded-xl text-white
                            bg-white/10 backdrop-blur-lg
                            border border-white/20
                            placeholder:text-white/60
                            focus:outline-none focus:border-white/40
                            transition-all duration-300
                            pl-12 pr-4
                            ${isScrolled ? 'h-10 text-sm' : 'h-12 text-base'}
                        `}
                  />
                  <svg
                    className={`
                        absolute left-4 top-1/2 -translate-y-1/2
                        text-white/60 transition-all duration-300
                        ${isScrolled ? 'w-4 h-4' : 'w-5 h-5'}
                    `}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>

                {/* Mobile Filters Button */}
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(true)}
                  className={`
                        md:hidden flex items-center gap-2
                        px-4 rounded-xl border border-white/20
                        text-white/80 hover:bg-white/10
                        transition-all duration-300
                        ${isScrolled ? 'h-10 text-sm' : 'h-12 text-base'}
                    `}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </form>
            </div>

            {/* Tab Navigation */}

            <div className="relative flex items-center mt-4">
              {showLeftArrow && (
                <button
                  onClick={() => scroll('left')}
                  className="absolute left-2 z-10 p-2.5 bg-black/80 rounded-full text-white shadow-lg hover:bg-black"
                  aria-label="Scroll left"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>
              )}

              <div
                ref={tabListRef}
                className={`
                                    flex overflow-x-auto gap-2 py-2 scroll-smooth hide-scrollbar
                                    px-0 transition-all duration-300
                                  
                                `}
                role="tablist"
                aria-label="Categories"
                onScroll={checkForScrollButtons}
              >
                {tabs.map((tab, index) => (
                  <button
                    key={tab.id}
                    data-category={tab.id}
                    type="button"
                    className={`
                                            text-sm flex-none px-2 py-1.5 rounded-md
                                            transition-all duration-200 whitespace-nowrap
                                            inline-flex items-center gap-2
                                            ${
                                              selectedTab === index
                                                ? 'bg-white/10 text-white'
                                                : 'text-white/70 hover:bg-white/10'
                                            }
                                        `}
                    role="tab"
                    onClick={() => {
                      setSelectedTab(index);
                      setFocusedTab(index);
                    }}
                  >
                    {/* Icon */}
                    {tabIcons[tab.id] &&
                      React.createElement(tabIcons[tab.id], {
                        className: 'h-4 w-4',
                        'aria-hidden': 'true',
                      })}
                    {/* Label */}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
              {showRightArrow && (
                <button
                  onClick={() => scroll('right')}
                  className="abolute right-2 p-2.5 bg-black/80 rounded-full text-white shadow-lg hover:bg-black"
                  aria-label="Scroll right"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              )}

              <div className="hidden md:block items-center gap-2 justify-end">
                <button
                  className={`px-4 py-1.5 bg-black text-white
                     border border-gray-700 rounded-md flex
                      items-center gap-2 font-medium hover:bg-gray-800
                       hover:border-none
                       ${isScrolled ? 'scale-95' : 'scale-100'}
`}
                  onClick={() => {
                    /* Add filter functionality */
                  }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="1.5"
                    stroke="currentColor"
                    className="h-4 w-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75"
                    />
                  </svg>

                  <span>Filters</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        {/* Content Area */}

        <div className="max-w-7xl mx-auto py-4">
          {tabs.map((tab, index) => (
            <div
              key={tab.id}
              role="tabpanel"
              id={`tabpanel-${tab.id}`}
              aria-labelledby={`tab-${tab.id}`}
              hidden={selectedTab !== index}
            >
              <div
                className={`grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4                                     
                ${isScrolled ? 'px-4 lg:px-0' : 'px-4 lg:px-0'}
`}
              >
                {filteredSpots.map((spot) => (
                  <div
                    key={spot.id}
                    className="group relative overflow-hidden transition-all duration-300"
                  >
                    {/* <PropertyCard spot={spot} /> */}
                    <ItemCard item={spot} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
