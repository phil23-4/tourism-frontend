"use client";
import React, { useState, useRef, useEffect } from "react";
import PropertyCard from "./PropertyCard";

function TabNavigation({ tabs, tabIcons, selectedTab, setSelectedTab, spots }) {
    const [focusedTab, setFocusedTab] = useState(0);
    const [showLeftArrow, setShowLeftArrow] = useState(false);
    const [showRightArrow, setShowRightArrow] = useState(false);
    const [filteredSpots, setFilteredSpots] = useState(spots);
    const tabListRef = useRef(null);

    useEffect(() => {
        checkForScrollButtons();
        window.addEventListener('resize', checkForScrollButtons);
        return () => window.removeEventListener('resize', checkForScrollButtons);
    }, []);

    useEffect(() => {
        filterSpots();
    }, [selectedTab]);

    const filterSpots = () => {
        const selectedCategory = tabs[selectedTab].id;
        if (selectedCategory === 'all') {
            setFilteredSpots(spots);
        } else {
            const filtered = spots.filter(spot => spot.category === selectedCategory);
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

    const handleKeyDown = (event) => {
        const tabCount = tabs.length;
        switch (event.key) {
            case "ArrowLeft":
                event.preventDefault();
                setFocusedTab((focusedTab - 1 + tabCount) % tabCount);
                break;
            case "ArrowRight":
                event.preventDefault();
                setFocusedTab((focusedTab + 1) % tabCount);
                break;
            case "Home":
                event.preventDefault();
                setFocusedTab(0);
                break;
            case "End":
                event.preventDefault();
                setFocusedTab(tabCount - 1);
                break;
            case "Enter":
            case " ":
                event.preventDefault();
                setSelectedTab(focusedTab);
                break;
            default:
                break;
        }
    };

    return (
        <section className="min-h-screen bg-black">
            {/* Hero Section */}
            <div className="relative h-[40vh] lg:h-[60vh]">
                {/* Video Background */}
                <div className="absolute inset-0 z-0">
                    <video
                        poster="/assets/black.webp"
                        className="h-full w-full object-cover"
                        autoPlay
                        loop
                        muted
                        playsInline
                    >
                        <source src="https://res.cloudinary.com/deqtri7ja/video/upload/v1744496832/Meet_In_Zim_q2sip6.mp4" type="video/mp4" />
                    </video>
                    <div className="absolute inset-0 bg-black/50" />
                </div>

                {/* Hero Content */}
                <div className="relative z-10 h-full flex flex-col items-center justify-center px-4">
                    {/* Logo - Mobile Only */}
                    <a href="/" className="lg:hidden mb-8">
                        <img
                            src="visit_zim.svg"
                            alt="Visit Zimbabwe"
                            className="h-8 w-auto"
                        />
                    </a>

                    {/* Hero Text */}
                    <div className="max-w-3xl text-center space-y-4">
                        <h1 className="text-4xl lg:text-6xl font-bold text-white">
                            Find your happy place.
                        </h1>
                        <p className="text-lg text-white/80">
                            Book a Wander with inspiring views, hotel-grade amenities,
                            dreamy beds, top-tier cleaning and 24/7 concierge service.
                        </p>
                    </div>
                </div>
            </div>

            {/* Sticky Navigation */}
            <div className="sticky top-0 z-50 bg-black/95 backdrop-blur-sm border-b border-white/10">
                <div className="max-w-7xl mx-auto">
                    {/* Mobile Navigation */}
                    <div className="lg:hidden px-4">
                        <div
                            ref={tabListRef}
                            className="flex overflow-x-auto gap-2 py-4 scroll-smooth hide-scrollbar"
                            role="tablist"
                            onScroll={checkForScrollButtons}
                        >
                            {tabs.map((tab, index) => (
                                <button
                                    key={tab.id}
                                    data-category={tab.id}
                                    className={`
                                        flex items-center gap-2 px-4 py-2.5 rounded-full
                                        text-sm font-medium whitespace-nowrap flex-none
                                        transition duration-200
                                        ${selectedTab === index
                                            ? 'bg-white text-black'
                                            : 'text-white/70 border border-white/20 hover:bg-white/10'
                                        }
                                    `}
                                    role="tab"
                                    onClick={() => {
                                        setSelectedTab(index);
                                        setFocusedTab(index);
                                    }}
                                >
                                    {tabIcons[tab.id] && React.createElement(tabIcons[tab.id], {
                                        className: "h-4 w-4",
                                        "aria-hidden": "true"
                                    })}
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Desktop Navigation */}
                    <div className="hidden lg:block">
                        <div className="relative flex items-center px-8 py-4">
                            {/* Scroll Buttons */}
                            <div className="absolute left-2 z-10">
                                {showLeftArrow && (
                                    <button
                                        onClick={() => scroll('left')}
                                        className="p-2 bg-black/80 rounded-full text-white shadow-lg hover:bg-black transition"
                                        aria-label="Scroll left"
                                    >
                                        <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                    </button>
                                )}
                            </div>

                            {/* Tabs */}
                            <div className="flex-1 px-8">
                                <div
                                    ref={tabListRef}
                                    className="flex overflow-x-auto gap-3 scroll-smooth hide-scrollbar"
                                    role="tablist"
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
                                                    ? 'bg-white text-black font-medium'
                                                    : 'text-white/70 hover:bg-white/10'}
                                            `}
                                            role="tab"
                                            onClick={() => {
                                                setSelectedTab(index);
                                                setFocusedTab(index);
                                            }}
                                        >
                                            {/* Icon */}
                                            {tabIcons[tab.id] && React.createElement(tabIcons[tab.id], {
                                                className: "h-4 w-4",
                                                "aria-hidden": "true"
                                            })}
                                            {/* Label */}
                                            <span>{tab.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Right Controls */}
                            <div className="flex items-center gap-4">
                                {showRightArrow && (
                                    <button
                                        onClick={() => scroll('right')}
                                        className="p-2 bg-black/80 rounded-full text-white shadow-lg hover:bg-black transition"
                                        aria-label="Scroll right"
                                    >
                                        <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                                        </svg>
                                    </button>
                                )}

                                <button
                                    className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg flex items-center gap-2 transition"
                                    onClick={() => {/* Filter functionality */ }}
                                >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                                    </svg>
                                    <span>Filters</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content Grid */}
            <main className="max-w-7xl mx-auto px-4 py-8">
                {tabs.map((tab, index) => (
                    <div
                        key={tab.id}
                        role="tabpanel"
                        id={`tabpanel-${tab.id}`}
                        aria-labelledby={`tab-${tab.id}`}
                        hidden={selectedTab !== index}
                    >
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredSpots.map((spot) => (
                                <PropertyCard key={spot.id} spot={spot} />
                            ))}
                        </div>
                    </div>
                ))}
            </main>
        </section>
    );
}

export default TabNavigation;
