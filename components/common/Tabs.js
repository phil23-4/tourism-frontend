'use client';
import React, { useState, useRef, useEffect } from 'react';
import PropertyCard from './PropertyCard';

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
            setIsScrolled(window.scrollY > 100);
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
                                width="128"
                                height="30"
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
                <section className="relative isolate w-full h-60 flex flex-col items-center justify-center">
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
                        <div className="absolute inset-0 bg-black/40" />
                    </div>

                    {/* Hero Content */}
                    <div className="relative z-10 max-w-[50rem] text-center px-4">
                        <h1 className="text-[32px] lg:text-5xl font-semibold mb-4">
                            Find your happy place.
                        </h1>
                        <p className="text-sm lg:text-base text-white/80 mb-8">
                            Book a Discover Zim with inspiring views, hotel-grade amenities, dreamy
                            beds, pristine cleaning and 24/7 concierge service.
                        </p>
                    </div>
                </section>
                {/* Search and Navigation */}
                <div
                    className={`
                    sticky top-0 z-50 w-full bg-black/95 backdrop-blur-md
                    transition-all duration-300
                    ${isScrolled ? 'py-2' : 'py-4'}
                `}
                >
                    <div className="max-w-[2600px] mx-auto px-4">
                        {/* Search Bar */}
                        <form
                            className={`
                            max-w-[50rem] mx-auto flex items-center gap-2
                            transition-all duration-300
                            ${isScrolled ? 'transform scale-95' : ''}
                        `}
                        >
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    placeholder="Search for a destination"
                                    className={`
                                        w-full bg-white/10 rounded-lg text-white 
                                        placeholder:text-gray-400 pl-10 pr-4
                                        focus:outline-none focus:ring-2 focus:ring-white/20
                                        transition-all duration-300
                                        ${isScrolled
                                            ? 'py-2 text-sm'
                                            : 'py-3 text-base'
                                        }
                                    `}
                                />
                                <svg
                                    className={`
                                        absolute left-3 top-1/2 -translate-y-1/2
                                        text-gray-400 transition-all duration-300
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
                            <button
                                type="submit"
                                className={`
                                    bg-white text-black rounded-lg font-medium
                                    hover:bg-white/90 transition-all duration-300
                                    ${isScrolled
                                        ? 'px-4 py-2 text-sm'
                                        : 'px-6 py-3 text-base'
                                    }
                                `}
                            >
                                Search
                            </button>
                        </form>

                        <div className="max-w-7xl mx-auto mt-8">
                            <div className=" rounded-lg shadow-lg">
                                <div className="relative flex items-center px-8">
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
                                        className="flex overflow-x-auto gap-3 py-6 scroll-smooth mr-6 hide-scrollbar w-full"
                                        role="tablist"
                                        aria-label="Property Categories"
                                        onScroll={checkForScrollButtons}
                                    >
                                        {tabs.map((tab, index) => (
                                            <button
                                                key={tab.id}
                                                data-category={tab.id}
                                                type="button"
                                                className={`
                                            text-sm flex-none px-4 py-2.5 rounded-md
                                            transition-all duration-200 whitespace-nowrap
                                            inline-flex items-center gap-2
                                            ${selectedTab === index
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

                                    <div className="flex items-center gap-2 justify-end">
                                        <button
                                            className="px-4 py-2.5 bg-black text-white border border-gray-700 rounded-md flex items-center gap-2 font-medium hover:bg-gray-800 hover:border-none"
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
                    </div>
                </div>
                {/* Content Area */}

                <div className="max-w-7xl mx-auto px-4 py-8">
                    {tabs.map((tab, index) => (
                        <div
                            key={tab.id}
                            role="tabpanel"
                            id={`tabpanel-${tab.id}`}
                            aria-labelledby={`tab-${tab.id}`}
                            hidden={selectedTab !== index}
                        >
                            <div className="py-8 grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                                {filteredSpots.map((spot) => (
                                    <div
                                        key={spot.id}
                                        className="group relative overflow-hidden rounded-2xl bg-zinc-900 hover:bg-zinc-800 transition-all duration-300"
                                    >
                                        <PropertyCard spot={spot} />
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
