export const STORE_CONFIGS = {
  standard: { id: 'standard', name: 'ShopVerse Marketplace', shortName: 'ShopVerse', badge: '24/7 · 2 DAYS DELIVERY', hoursText: 'Open 24 Hours', deliveryEta: '🚚 Delivery in 2 Days', startHour: 0, endHour: 24 },
  daily_needs: { id: 'daily_needs', name: 'SingaiExpress Daily Needs', shortName: 'SingaiExpress', badge: '8 AM – 8 PM · 1 HR DELIVERY', hoursText: '8:00 AM – 8:00 PM IST', deliveryEta: '⚡ Express Delivery in 1 Hour', startHour: 8, endHour: 20 },
  nightbite: { id: 'nightbite', name: 'NightBite Cravings', shortName: 'NightBite', badge: '4 PM – 10 PM · 1 HR DELIVERY', hoursText: '4:00 PM – 10:00 PM IST', deliveryEta: '🔥 Hot Delivery in 1 Hour', startHour: 16, endHour: 22 },
};

export function getISTHour() {
  try { return parseInt(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit' }), 10) % 24; }
  catch { return new Date().getHours(); }
}

export function getStoreStatus(businessType = 'standard', userInfo = null) {
  const cfg = STORE_CONFIGS[businessType] || STORE_CONFIGS.standard;
  const isAdmin = Boolean(userInfo?.is_superuser || userInfo?.admin);
  if (cfg.startHour === 0 && cfg.endHour === 24) return { isOpen: true, statusLabel: 'Open 24/7 · 2 Days Delivery', config: cfg };
  const h = getISTHour();
  if (h >= cfg.startHour && h < cfg.endHour) return { isOpen: true, statusLabel: `Open Now · ${cfg.deliveryEta}`, config: cfg };
  if (isAdmin) return { isOpen: true, statusLabel: `Admin Preview · ${cfg.deliveryEta}`, config: cfg };
  return { isOpen: false, statusLabel: `Closed · Opens at ${cfg.startHour === 8 ? '8:00 AM' : '4:00 PM'}`, config: cfg };
}
