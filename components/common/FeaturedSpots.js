"use client";
import React from "react";
import PropertyCard from "./PropertyCard";

function FeaturedSpots({ spots, setSelectedSpot }) {
    return (
        <section className="px-5 py-20 bg-stone-50 text-black">
            <h2 className="mb-16 text-5xl text-center max-sm:text-3xl">
                Featured Summer Spots
            </h2>
            <div className="grid gap-8 grid-cols-[repeat(3,1fr)] max-md:grid-cols-[repeat(2,1fr)] max-sm:grid-cols-[1fr]">
                {spots.map((spot) => (
                    <PropertyCard
                        key={spot.id}
                        spot={spot}
                        onSelect={setSelectedSpot}
                    />
                ))}
            </div>
        </section>
    );
}

export default FeaturedSpots;
