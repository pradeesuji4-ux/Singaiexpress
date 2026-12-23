// Background Center: Singampunari Bus Stand -> Covers A. Kalappur & all sides around Singampunari
export const SINGAMPUNARI_CENTER = {
  name: 'Singampunari Bus Stand',
  lat: 10.2016,
  lng: 78.4319,
  maxRadiusKm: 5.5,
};

export const SERVICEABLE_AREA_KEYWORDS = [
  'singampunari',
  'bus stand',
  'royal mobiles',
  'kannamangalapatti',
  'kalappur',
  'a.kalappur',
  'a kalappur',
  's.s.kottai',
  'ss kottai',
  's s kottai',
  'mallakottai',
  'amman kovil',
  '630502',
  '630501',
];

export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function checkSingampunariServiceability({ lat, lng, addressText = '', pinCode = '' }) {
  if (typeof lat === 'number' && typeof lng === 'number' && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, lat, lng);
    const isWithin = dist <= SINGAMPUNARI_CENTER.maxRadiusKm;
    return {
      deliverable: isWithin,
      message: isWithin
        ? 'Deliverable to this address'
        : 'Sorry, we do not deliver to this location yet.',
    };
  }

  const combined = `${addressText} ${pinCode}`.toLowerCase();
  const matched = SERVICEABLE_AREA_KEYWORDS.some((kw) => combined.includes(kw));
  return {
    deliverable: matched,
    message: matched
      ? 'Deliverable to this address'
      : 'Sorry, we do not deliver to this location yet.',
  };
}
