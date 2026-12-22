const OFFERS_STORAGE_KEY = 'sv_store_offers_v1';

export const DEFAULT_STORE_OFFERS = {
  standard: {
    active: false,
    badge: 'OFFER ZONE',
    title: 'Offers Coming Soon!',
    subtitle: 'Exciting deals on electronics, fashion & home essentials for Singampunari.',
    code: '',
  },
  daily_needs: {
    active: false,
    badge: 'FRESH DEALS',
    title: 'Offers Coming Soon!',
    subtitle: 'Special morning discounts on fresh milk, vegetables & daily groceries.',
    code: '',
  },
  nightbite: {
    active: false,
    badge: 'CRAVING DEALS',
    title: 'Offers Coming Soon!',
    subtitle: 'Combo meals & evening snack offers coming soon from our Singampunari kitchen.',
    code: '',
  },
};

export function getStoreOffers() {
  try {
    const raw = localStorage.getItem(OFFERS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORE_OFFERS };
    const parsed = JSON.parse(raw);
    return {
      standard: { ...DEFAULT_STORE_OFFERS.standard, ...(parsed.standard || {}) },
      daily_needs: { ...DEFAULT_STORE_OFFERS.daily_needs, ...(parsed.daily_needs || {}) },
      nightbite: { ...DEFAULT_STORE_OFFERS.nightbite, ...(parsed.nightbite || {}) },
    };
  } catch {
    return { ...DEFAULT_STORE_OFFERS };
  }
}

export function saveStoreOffer(businessType, updatedFields) {
  const all = getStoreOffers();
  all[businessType] = {
    ...(all[businessType] || DEFAULT_STORE_OFFERS[businessType]),
    ...updatedFields,
  };
  localStorage.setItem(OFFERS_STORAGE_KEY, JSON.stringify(all));
  return all;
}
