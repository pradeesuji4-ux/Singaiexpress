const STORAGE_KEY = 'sv_custom_store_timings_v3';

export const STORE_CONFIGS = {
  standard: {
    name: 'ShopVerse Marketplace',
    shortName: 'ShopVerse',
    openHour: 0,
    closeHour: 24,
    mode: 'always_open',
    hoursText: 'Open 24 Hours · 7 Days a Week',
    deliveryEta: 'Delivery in 2 Days',
    badgeBg: '#eef2ff',
    badgeColor: '#4f46e5',
    closedNews: 'ShopVerse Marketplace is preparing fresh stock for tomorrow.',
  },
  daily_needs: {
    name: 'SingaiExpress Daily Needs',
    shortName: 'Daily Needs',
    openHour: 8,
    closeHour: 20,
    mode: 'always_open',
    hoursText: 'Open 24 Hours · 60-Min Express',
    deliveryEta: 'Express Delivery in 60 Mins',
    badgeBg: '#ecfdf5',
    badgeColor: '#059669',
    closedNews: 'Fresh farm milk, country eggs, bakery bread & morning harvest vegetables arrive fresh at opening time!',
  },
  nightbite: {
    name: 'NightBite Cravings',
    shortName: 'NightBite',
    openHour: 16,
    closeHour: 22,
    mode: 'always_open',
    hoursText: 'Open 24 Hours · Hot Delivery in 45 Mins',
    deliveryEta: 'Hot Delivery in 45–60 Mins',
    badgeBg: '#fff1f2',
    badgeColor: '#e11d48',
    closedNews: 'Our Singampunari cloud kitchen fires up fresh at opening time with hot grilled burgers, chilled mint mojitos & crispy sandwiches!',
  },
};

export function formatHour12(h) {
  const hour = Number(h);
  if (Number.isNaN(hour) || hour === 0 || hour === 24) return '12:00 AM';
  if (hour === 12) return '12:00 PM';
  return hour > 12 ? `${hour - 12}:00 PM` : `${hour}:00 AM`;
}

export function getStoreConfigs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : {};
    const merged = {};
    Object.keys(STORE_CONFIGS).forEach((key) => {
      const base = STORE_CONFIGS[key];
      const custom = saved[key] || {};
      const mode = custom.mode || base.mode;
      const openHour = custom.openHour !== undefined ? Number(custom.openHour) : base.openHour;
      const closeHour = custom.closeHour !== undefined ? Number(custom.closeHour) : base.closeHour;

      let hoursText = 'Open 24 Hours · 7 Days a Week';
      if (mode === 'custom' || mode === 'auto') {
        hoursText = `${formatHour12(openHour)} – ${formatHour12(closeHour)} IST`;
      } else if (mode === 'force_open' || mode === 'open') {
        hoursText = `Force Open Now · ${base.deliveryEta}`;
      } else if (mode === 'force_closed' || mode === 'closed') {
        hoursText = 'Temporarily Closed';
      }

      merged[key] = { ...base, ...custom, mode, openHour, closeHour, hoursText };
    });
    return merged;
  } catch {
    return { ...STORE_CONFIGS };
  }
}

export function saveStoreConfig(bType, partial) {
  const current = getStoreConfigs();
  const next = { ...current, [bType]: { ...current[bType], ...partial } };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  try {
    window.dispatchEvent(new Event('sv-timing-updated'));
  } catch {}
  return getStoreConfigs();
}

export function getIstHour() {
  try {
    const str = new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false });
    const num = parseInt(str, 10);
    return Number.isNaN(num) ? new Date().getHours() : num % 24;
  } catch {
    return new Date().getHours();
  }
}

export function getStoreStatus(bType = 'standard') {
  const all = getStoreConfigs();
  const cfg = all[bType] || all.standard;
  const nowHour = getIstHour();
  const modeVal = String(cfg.mode || 'always_open').toLowerCase();

  if (modeVal === 'always_open' || modeVal === 'force_open' || modeVal === 'open') {
    return {
      isOpen: true,
      statusLabel: `Open Now · ${cfg.deliveryEta}`,
      nextOpenLabel: 'Open Now',
      config: cfg,
    };
  }

  if (modeVal === 'force_closed' || modeVal === 'closed') {
    return {
      isOpen: false,
      statusLabel: `Closed · Opens at ${formatHour12(cfg.openHour)} IST`,
      nextOpenLabel: `Opens Tomorrow at ${formatHour12(cfg.openHour)} IST`,
      config: cfg,
    };
  }

  // Custom Opening Hours mode
  const openH = Number(cfg.openHour);
  const closeH = Number(cfg.closeHour);
  const isOpen = openH < closeH
    ? (nowHour >= openH && nowHour < closeH)
    : (nowHour >= openH || nowHour < closeH);

  if (isOpen) {
    return {
      isOpen: true,
      statusLabel: `Open Now · Closes at ${formatHour12(closeH)}`,
      nextOpenLabel: `Open until ${formatHour12(closeH)} IST`,
      config: cfg,
    };
  }

  const opensToday = openH < closeH && nowHour < openH;
  return {
    isOpen: false,
    statusLabel: `Closed · Opens at ${formatHour12(openH)} IST`,
    nextOpenLabel: `${opensToday ? 'Opens Today' : 'Opens Tomorrow'} at ${formatHour12(openH)} IST`,
    config: cfg,
  };
}
