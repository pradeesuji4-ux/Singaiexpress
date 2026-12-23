export const SINGAMPUNARI_CENTER = {
  name: 'Singampunari Bus Stand',
  lat: 10.2016,
  lng: 78.4319,
  pinCode: '630502',
};

const RADIUS_STORAGE_KEY = 'sv_delivery_radius_km_v1';
export const DEFAULT_DELIVERY_KM = 5;

export function getDeliveryRadiusKm() {
  try {
    const val = Number(localStorage.getItem(RADIUS_STORAGE_KEY));
    return val >= 1 && val <= 100 ? val : DEFAULT_DELIVERY_KM;
  } catch {
    return DEFAULT_DELIVERY_KM;
  }
}

export function setDeliveryRadiusKm(km) {
  const num = Math.max(1, Math.min(100, Number(km) || DEFAULT_DELIVERY_KM));
  localStorage.setItem(RADIUS_STORAGE_KEY, String(num));
  try { window.dispatchEvent(new Event('sv-radius-updated')); } catch {}
  return num;
}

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
  const maxKm = getDeliveryRadiusKm();
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return { deliverable: true, distanceKm: 0, maxKm };
  }
  const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, lat, lng);
  return {
    deliverable: dist <= maxKm,
    distanceKm: Number(dist.toFixed(2)),
    maxKm,
  };
}
