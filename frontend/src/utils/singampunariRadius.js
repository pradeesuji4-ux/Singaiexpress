export const SINGAMPUNARI_CENTER = {
  name: 'Singampunari Bus Stand',
  lat: 10.2016,
  lng: 78.4319,
  pinCode: '630502',
};

export const MAX_DELIVERY_KM = 5;

export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function checkSingampunariServiceability({ lat, lng } = {}) {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return { deliverable: true, distanceKm: 0 };
  }
  const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, lat, lng);
  return {
    deliverable: dist <= MAX_DELIVERY_KM,
    distanceKm: Number(dist.toFixed(2)),
  };
}
