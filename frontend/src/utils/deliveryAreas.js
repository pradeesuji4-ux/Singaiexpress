const AREAS_STORAGE_KEY = 'sv_delivery_areas_list_v1';

export const DEFAULT_DELIVERY_AREAS = [
  'Singampunari Town',
  'Kannamangalapatti',
  'A. Kalappur',
  'S.S. Kottai',
  'Piranmalai',
];

export function getDeliveryAreas() {
  try {
    const raw = localStorage.getItem(AREAS_STORAGE_KEY);
    if (!raw) return [...DEFAULT_DELIVERY_AREAS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return [...DEFAULT_DELIVERY_AREAS];
  } catch {
    return [...DEFAULT_DELIVERY_AREAS];
  }
}

export function saveDeliveryAreas(areasList) {
  const cleaned = Array.from(
    new Set(
      (areasList || [])
        .map((a) => String(a || '').trim())
        .filter(Boolean)
    )
  );
  const finalAreas = cleaned.length > 0 ? cleaned : [...DEFAULT_DELIVERY_AREAS];
  localStorage.setItem(AREAS_STORAGE_KEY, JSON.stringify(finalAreas));
  return finalAreas;
}
