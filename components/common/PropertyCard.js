"use client";
/* eslint-disable @next/next/no-img-element -- remote/arbitrary image sources; next/image needs allow-listed domains and known dimensions */
import React from "react";

function PropertyCard({ spot, isCompact = false, onSelect }) {
    const handleKeyDown = (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (onSelect) onSelect(spot);
        }
    };

    if (isCompact) {
        return (
            <div className="p-4 text-white">
                <h3 className="mb-2 text-xl">{spot.title}</h3>
                <p className="mb-1 text-gray-300">{spot.location}</p>
                <p className="font-semibold">{spot.price}</p>
            </div>
        );
    }

    return (
        <article
            className="overflow-hidden rounded-xl transition-transform cursor-pointer duration-300 ease-in-out shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:transform hover:scale-[1.02]"
            role="button"
            tabIndex={0}
            aria-label={`View details for ${spot.title} in ${spot.location}`}
            onKeyDown={handleKeyDown}
            onClick={() => onSelect && onSelect(spot)}
        >
            <img
                className="object-cover overflow-hidden w-full aspect-square h-[300px]"
                src={spot.image}
                alt={`${spot.title} in ${spot.location}`}
            />
            <div className="p-5">
                <h3 className="mb-2 text-2xl">{spot.title}</h3>
                <p className="mb-3 text-stone-500">{spot.location}</p>
                <p className="text-xl font-semibold text-blue-900">{spot.price}</p>
            </div>
        </article>


    );
}

export default PropertyCard;
