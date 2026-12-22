const STORAGE_KEY = 'sv_store_timings_v1';

export const DEFAULT_STORE_CONFIGS = {
  standard: {
    key: 'standard',
    name: 'ShopVerse Marketplace',
    shortName: 'ShopVerse',
    mode: 'always_open',
    openHour: 0,
    closeHour: 24,
    deliveryEta: 'Delivery in 2 Days',
    hoursText: 'Open 24 Hours · 7 Days a Week',
    closedNews: 'We are open 24/7 across Singampunari & Kannamangalapatti!',
    badgeColor: '#4f46e5',
    badgeBg: '#eef2ff',
  },
  daily_needs: {
    key: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    shortName: 'Daily Needs',
    mode: 'scheduled',
    openHour: 8,
    closeHour: 20,
    deliveryEta: 'Express Delivery in 1 Hour',
    hoursText: '8:00 AM – 8:00 PM IST',
    closedNews: 'Fresh farm milk, country eggs, bakery bread & morning harvest vegetables arrive fresh every morning at 8:00 AM!',
    badgeColor: '#059669',
    badgeBg: '#ecfdf5',
  },
  nightbite: {
    key: 'nightbite',
    name: 'NightBite Cravings',
    shortName: 'NightBite',
    mode: 'scheduled',
    openHour: 16,
    closeHour: 22,
    deliveryEta: 'Hot Delivery in 1 Hour',
    hoursText: '4:00 PM – 10:00 PM IST',
    closedNews: 'Our Singampunari cloud kitchen fires up fresh at 4:00 PM with hot grilled burgers, chilled mint mojitos & crispy sandwiches!',
    badgeColor: '#e11d48',
    badgeBg: '#fff1f2',
  },
};

export const STORE_CONFIGS = DEFAULT_STORE_CONFIGS;

export function formatHour12(hour24) {
  const h = Number(hour24) % 24;
  if (h === 0) return '12:00 AM';
  if (h === 12) return '12:00 PM';
  return h > 12 ? `${h - 12}:00 PM` : `${h}:00 AM`;
}

export function getStoreConfigs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORE_CONFIGS };
    const parsed = JSON.parse(raw);
    const merged = {};
    for (const k of Object.keys(DEFAULT_STORE_CONFIGS)) {
      const base = DEFAULT_STORE_CONFIGS[k];
      const item = { ...base, ...(parsed[k] || {}) };
      if (k === 'standard') {
        item.mode = 'always_open';
        item.hoursText = 'Open 24 Hours · 7 Days a Week';
      } else if (item.mode === 'always_open') {
        item.hoursText = 'Open 24 Hours · 7 Days a Week';
      } else if (item.mode === 'force_closed') {
        item.hoursText = `Reopens Tomorrow at ${formatHour12(item.openHour)} IST`;
      } else {
        item.hoursText = `${formatHour12(item.openHour)} – ${formatHour12(item.closeHour)} IST`;
      }
      merged[k] = item;
    }
    return merged;
  } catch {
    return { ...DEFAULT_STORE_CONFIGS };
  }
}

export function saveStoreConfig(businessType, updatedFields) {
  const all = getStoreConfigs();
  all[businessType] = {
    ...(all[businessType] || DEFAULT_STORE_CONFIGS[businessType]),
    ...updatedFields,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  try { window.dispatchEvent(new Event('sv-timing-updated')); } catch {}
  return all;
}

export function getIstHour() {
  try {
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    const istDate = new Date(utcMs + 5.5 * 3600000);
    return istDate.getHours();
  } catch {
    return new Date().getHours();
  }
}

export function getStoreStatus(businessType = 'standard') {
  const configs = getStoreConfigs();
  const cfg = configs[businessType] || configs.standard;
  const hour = getIstHour();

  // First shop (ShopVerse) is ALWAYS open 24/7
  if (businessType === 'standard' || cfg.mode === 'always_open') {
    return {
      isOpen: true,
      config: cfg,
      statusLabel: `Open 24/7 · ${cfg.deliveryEta}`,
      nextOpenLabel: 'Open 24 Hours',
    };
  }

  const openH = Number(cfg.openHour);
  const closeH = Number(cfg.closeHour);

  if (cfg.mode === 'force_closed') {
    return {
      isOpen: false,
      config: cfg,
      statusLabel: 'Closed Now',
      nextOpenLabel: `Opens Tomorrow at ${formatHour12(openH)} IST`,
    };
  }

  const inWindow = openH < closeH
    ? (hour >= openH && hour < closeH)
    : (hour >= openH || hour < closeH);

  const isBeforeOpeningToday = hour < openH;
  const nextOpenText = isBeforeOpeningToday
    ? `Opens Today at ${formatHour12(openH)} IST`
    : `Opens Tomorrow at ${formatHour12(openH)} IST`;

  return {
    isOpen: inWindow,
    config: cfg,
    statusLabel: inWindow ? `Open Now · ${cfg.deliveryEta}` : `Closed · ${nextOpenText}`,
    nextOpenLabel: nextOpenText,
  };
}
