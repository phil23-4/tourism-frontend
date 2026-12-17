// Geo helpers for the distance filter.
//
// The API stores locations as GeoJSON: coordinates are [longitude, latitude].
// Reversing them is a classic bug (it put markers in the Indian Ocean), so the
// conversion lives in one tested place.

const EARTH_RADIUS_KM = 6371;
const KM_PER_DEGREE = Math.PI / 180;

export function toLatLng(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null;

  const [longitude, latitude] = coordinates.map(Number);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return { latitude, longitude };
}

export function haversineKm(from, to) {
  if (!from || !to) return Number.POSITIVE_INFINITY;

  const lat1 = from.lat * KM_PER_DEGREE;
  const lat2 = to.lat * KM_PER_DEGREE;
  const deltaLat = (to.lat - from.lat) * KM_PER_DEGREE;
  const deltaLng = (to.lng - from.lng) * KM_PER_DEGREE;

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// `userLocation` is { lat, lng }; `coordinates` is GeoJSON [lng, lat].
export function isWithinDistance(coordinates, userLocation, maxDistanceKm) {
  const point = toLatLng(coordinates);

  if (!point || !userLocation || !Number.isFinite(Number(maxDistanceKm))) {
    return false;
  }

  const distance = haversineKm(
    { lat: Number(userLocation.lat), lng: Number(userLocation.lng) },
    { lat: point.latitude, lng: point.longitude }
  );

  return distance <= Number(maxDistanceKm);
}
