// Center Point: Singampunari Royal Mobiles, Singampunari (Tamil Nadu 630502)
export const SINGAMPUNARI_CENTER = {
  name: 'Singampunari Royal Mobiles',
  lat: 10.2016,
  lng: 78.4319,
  maxRadiusKm: 5.0,
};

// Local areas & pincodes within 5 km of Singampunari Royal Mobiles
export const WITHIN_5KM_KEYWORDS = [
  'singampunari',
  'kannamangalapatti',
  'kalappur',
  'a.kalappur',
  'a kalappur',
  's.s.kottai',
  'ss kottai',
  's s kottai',
  'mallakottai',
  'amman kovil',
  'royal mobiles',
  '630502',
  '630501',
];

export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371; // Earth radius in km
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
  // 1. If exact GPS coordinates are available, strictly check 5 km radius from Singampunari Royal Mobiles
  if (typeof lat === 'number' && typeof lng === 'number' && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, lat, lng);
    const isWithin = dist <= SINGAMPUNARI_CENTER.maxRadiusKm;
    return {
      deliverable: isWithin,
      distanceKm: Number(dist.toFixed(2)),
      message: isWithin
        ? `Deliverable (${dist.toFixed(1)} km from Singampunari Royal Mobiles)`
        : `Not deliverable for this address (${dist.toFixed(1)} km away · We currently deliver only within 5 km of Singampunari Royal Mobiles).`,
    };
  }

  // 2. Otherwise validate saved address text / pincode against 5 km Singampunari zone
  const combined = `${addressText} ${pinCode}`.toLowerCase();
  const matched = WITHIN_5KM_KEYWORDS.some((kw) => combined.includes(kw));
  return {
    deliverable: matched,
    distanceKm: matched ? 2.0 : null,
    message: matched
      ? 'Deliverable within 5 km of Singampunari Royal Mobiles'
      : 'Not deliverable for this address (Outside 5 km of Singampunari Royal Mobiles).',
  };
}
