const OFFERS_STORAGE_KEY = 'sv_store_offers_v1';

export const DEFAULT_OFFERS = {
  standard: {
    active: false,
    status: 'coming_soon',
    headline: 'Offers Coming Soon!',
    subtitle: 'Exciting deals on electronics, fashion & home essentials.',
    promoCode: '',
  },
  daily_needs: {
    active: false,
    status: 'coming_soon',
    headline: 'Offers Coming Soon!',
    subtitle: 'Fresh morning harvest & daily grocery savings arriving soon.',
    promoCode: '',
  },
  nightbite: {
    active: false,
    status: 'coming_soon',
    headline: 'Offers Coming Soon!',
    subtitle: 'Late-night combo offers & hot snack deals coming soon.',
    promoCode: '',
  },
};

export function getOfferConfigs() {
  try {
    const raw = localStorage.getItem(OFFERS_STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : {};
    const merged = {};
    Object.keys(DEFAULT_OFFERS).forEach((k) => {
      merged[k] = { ...DEFAULT_OFFERS[k], ...(saved[k] || {}) };
    });
    return merged;
  } catch {
    return { ...DEFAULT_OFFERS };
  }
}

export function saveOfferConfig(bKey, partial) {
  const current = getOfferConfigs();
  const next = { ...current, [bKey]: { ...current[bKey], ...partial } };
  localStorage.setItem(OFFERS_STORAGE_KEY, JSON.stringify(next));
  try { window.dispatchEvent(new Event('sv-offers-updated')); } catch {}
  return getOfferConfigs();
}
