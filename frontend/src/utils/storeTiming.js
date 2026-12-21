export const STORE_CONFIGS = {
  standard: {
    id: 'standard',
    name: 'ShopVerse Marketplace',
    shortName: 'ShopVerse Store',
    badge: '24/7 OPEN',
    hoursText: 'Open 24 Hours',
    description: 'Electronics, fashion, accessories, home appliances and rental items.',
    startHour: 0,
    endHour: 24,
  },
  daily_needs: {
    id: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    shortName: 'SingaiExpress',
    badge: '8 AM – 8 PM',
    hoursText: '8:00 AM – 8:00 PM IST',
    description: 'Fresh milk, eggs, bread, groceries and daily essentials delivered fast.',
    startHour: 8,
    endHour: 20,
  },
  nightbite: {
    id: 'nightbite',
    name: 'NightBite Cravings',
    shortName: 'NightBite',
    badge: '4 PM – 10 PM',
    hoursText: '4:00 PM – 10:00 PM IST',
    description: 'Burgers, sandwiches, snacks, chaat, egg specials, shakes & desserts.',
    startHour: 16,
    endHour: 22,
  },
};

export function getISTHour() {
  try {
    const istString = new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit' });
    return parseInt(istString, 10) % 24;
  } catch {
    return new Date().getHours();
  }
}

export function getStoreStatus(businessType = 'standard', userInfo = null) {
  const cfg = STORE_CONFIGS[businessType] || STORE_CONFIGS.standard;
  const isSuperAdmin = Boolean(userInfo?.is_superuser || userInfo?.admin);

  if (cfg.startHour === 0 && cfg.endHour === 24) {
    return { isOpen: true, statusLabel: 'Open Now · 24/7', config: cfg };
  }

  const hour = getISTHour();
  const isOpen = hour >= cfg.startHour && hour < cfg.endHour;

  if (isOpen) {
    return { isOpen: true, statusLabel: `Open Now (${cfg.hoursText})`, config: cfg };
  }
  if (isSuperAdmin) {
    return { isOpen: true, statusLabel: `Closed for Users · SuperAdmin Override`, config: cfg };
  }
  const openTimeText = cfg.startHour === 8 ? '8:00 AM' : '4:00 PM';
  return { isOpen: false, statusLabel: `Closed · Opens at ${openTimeText}`, config: cfg };
}
