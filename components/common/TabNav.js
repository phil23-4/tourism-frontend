"use client";
import React, { useState, useRef, useEffect } from "react";
import PropertyCard from "./PropertyCard";
import SearchForm from "./Search";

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
        <section className="relative min-h-screen bg-black">
            <div className="sticky top-0 z-40 w-full bg-dark/95 backdrop-blur-md border-b border-white/10">
                <SearchForm />
                <div className="max-w-7xl mx-auto mt-8">
                    {/* Mobile Tab Navigation */}
                    <div className="lg:hidden relative flex items-center px-4">
                        <div
                            ref={tabListRef}
                            className="flex overflow-x-auto gap-2 py-4 scroll-smooth hide-scrollbar w-full"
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
                                        text-sm flex-none px-4 py-2 rounded-full
                                        transition-all duration-200 whitespace-nowrap
                                        inline-flex items-center gap-2
                                        ${selectedTab === index
                                            ? 'bg-white text-black font-medium'
                                            : 'text-white/70 border border-white/20 hover:bg-white/10'}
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

                    {/* Desktop Tab Navigation */}
                    <div className="hidden lg:block">
                        <div className="relative flex items-center px-8">
                            {showLeftArrow && (
                                <button
                                    onClick={() => scroll('left')}
                                    className="absolute left-2 z-10 p-2.5 bg-black/80 rounded-full text-white shadow-lg hover:bg-black"
                                    aria-label="Scroll left"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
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
                            {showRightArrow && (
                                <button
                                    onClick={() => scroll('right')}
                                    className="abolute right-2 p-2.5 bg-black/80 rounded-full text-white shadow-lg hover:bg-black"
                                    aria-label="Scroll right"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </button>
                            )}

                            <div className="flex items-center gap-2 justify-end">

                                <button
                                    className="px-4 py-2.5 bg-black text-white border border-gray-700 rounded-md flex items-center gap-2 font-medium hover:bg-gray-800 hover:border-none"
                                    onClick={() => {/* Add filter functionality */ }}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
                                    </svg>

                                    <span>Filters</span>
                                </button>


                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content Area */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
        </section>
    );
}

export default TabNavigation;
