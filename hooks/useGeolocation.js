import { useState } from 'react';

export function useGeolocation() {
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const getUserLocation = () => {
    setIsLoading(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      setIsLoading(false);
      return;
    }

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(location);
          setIsLoading(false);
          resolve(location);
        },
        (error) => {
          const errorMessage =
            error.code === 1
              ? 'Location access denied. Please enable location services.'
              : 'Unable to get your location. Please try again.';
          setLocationError(errorMessage);
          setIsLoading(false);
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0,
        }
      );
    });
  };

  return {
    userLocation,
    locationError,
    isLoading,
    getUserLocation,
    setLocationError,
  };
}
