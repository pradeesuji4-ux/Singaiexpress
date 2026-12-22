export const DEFAULT_STORE_CONFIGS = {
  standard: {
    id: 'standard',
    name: 'ShopVerse Marketplace',
    shortName: 'ShopVerse',
    badge: '24/7 · 2 DAYS DELIVERY',
    hoursText: 'Open 24 Hours',
    deliveryEta: '🚚 Delivery in 2 Days',
    mode: '24_7', // '24_7' | 'scheduled' | 'force_open' | 'force_closed'
    startHour: 0,
    endHour: 24,
  },
  daily_needs: {
    id: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    shortName: 'SingaiExpress',
    badge: '8 AM – 8 PM · 1 HR DELIVERY',
    hoursText: '8:00 AM – 8:00 PM IST',
    deliveryEta: '⚡ Express Delivery in 1 Hour',
    mode: 'scheduled',
    startHour: 8,
    endHour: 20,
  },
  nightbite: {
    id: 'nightbite',
    name: 'NightBite Cravings',
    shortName: 'NightBite',
    badge: '4 PM – 10 PM · 1 HR DELIVERY',
    hoursText: '4:00 PM – 10:00 PM IST',
    deliveryEta: '🔥 Hot Delivery in 1 Hour',
    mode: 'scheduled',
    startHour: 16,
    endHour: 22,
  },
};

const STORAGE_KEY = 'sv_dynamic_store_timings_v1';

export function formatHour12(h) {
  const hour = Number(h) % 24;
  if (hour === 0) return '12:00 AM';
  if (hour === 12) return '12:00 PM';
  return hour > 12 ? `${hour - 12}:00 PM` : `${hour}:00 AM`;
}

export function getStoreConfigs() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    const merged = {};
    Object.keys(DEFAULT_STORE_CONFIGS).forEach((key) => {
      const base = DEFAULT_STORE_CONFIGS[key];
      const custom = saved[key] || {};
      const mode = custom.mode || base.mode;
      const startHour = custom.startHour !== undefined ? Number(custom.startHour) : base.startHour;
      const endHour = custom.endHour !== undefined ? Number(custom.endHour) : base.endHour;
      const is247 = mode === '24_7' || (startHour === 0 && endHour === 24);
      const hoursText =
        mode === 'force_closed'
          ? 'Temporarily Closed'
          : is247
          ? 'Open 24 Hours'
          : `${formatHour12(startHour)} – ${formatHour12(endHour)} IST`;
      merged[key] = { ...base, ...custom, mode, startHour, endHour, hoursText };
    });
    return merged;
  } catch {
    return DEFAULT_STORE_CONFIGS;
  }
}

export function saveStoreConfig(businessType, updates) {
  try {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    current[businessType] = { ...(current[businessType] || {}), ...updates };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new Event('sv_store_timing_updated'));
  } catch {}
}

export const STORE_CONFIGS = getStoreConfigs();

export function getISTHour() {
  try {
    return parseInt(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit' }), 10) % 24;
  } catch {
    return new Date().getHours();
  }
}

export function getStoreStatus(businessType = 'standard', userInfo = null) {
  const allConfigs = getStoreConfigs();
  const cfg = allConfigs[businessType] || allConfigs.standard;
  const isAdmin = Boolean(userInfo?.is_superuser || userInfo?.admin);

  if (cfg.mode === 'force_closed') {
    if (isAdmin) return { isOpen: true, statusLabel: `Admin Preview (Closed for Users) · ${cfg.deliveryEta}`, config: cfg };
    return { isOpen: false, statusLabel: 'Closed by Store Admin · Opens Soon', config: cfg };
  }

  if (cfg.mode === 'force_open' || cfg.mode === '24_7' || (cfg.startHour === 0 && cfg.endHour === 24)) {
    return { isOpen: true, statusLabel: `Open Now · ${cfg.deliveryEta}`, config: cfg };
  }

  const h = getISTHour();
  const isWithin =
    cfg.startHour < cfg.endHour
      ? h >= cfg.startHour && h < cfg.endHour
      : h >= cfg.startHour || h < cfg.endHour;

  if (isWithin) {
    return { isOpen: true, statusLabel: `Open Now · ${cfg.deliveryEta}`, config: cfg };
  }
  if (isAdmin) {
    return { isOpen: true, statusLabel: `Admin Preview · Opens at ${formatHour12(cfg.startHour)}`, config: cfg };
  }
  return { isOpen: false, statusLabel: `Closed · Opens at ${formatHour12(cfg.startHour)}`, config: cfg };
}
