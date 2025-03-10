import { useEffect, useState } from 'react';

export default function DistanceDisplay({ attraction, userLocation }) {
  const [distance, setDistance] = useState(null);

  useEffect(() => {
    const calculateDistance = () => {
      if (!userLocation || !attraction?.location?.coordinates) return null;

      const R = 6371; // Earth's radius in km
      const lat1 = (userLocation.lat * Math.PI) / 180;
      const lat2 = (attraction.location.coordinates[1] * Math.PI) / 180;
      const lon1 = (userLocation.lng * Math.PI) / 180;
      const lon2 = (attraction.location.coordinates[0] * Math.PI) / 180;

      const dLat = lat2 - lat1;
      const dLon = lon2 - lon1;

      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1) *
          Math.cos(lat2) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);

      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const d = R * c; // Distance in km

      return Math.round(d);
    };

    const dist = calculateDistance();
    setDistance(dist);
  }, [attraction, userLocation]);

  if (!distance) return null;

  return (
    <div className="flex items-center gap-1 text-xs text-gray-400">
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
        />
      </svg>
      <span>{distance} km away</span>
    </div>
  );
}
