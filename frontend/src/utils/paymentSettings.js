const PAY_SETTINGS_KEY = 'sv_upi_payment_settings_v1';

export const DEFAULT_PAYMENT_SETTINGS = {
  upiId: 'singaiexpress@okaxis',
  merchantName: 'SingaiExpress Singampunari',
  adminWhatsapp: '919876543210',
  enableCod: true,
  enableUpi: true,
};

export function getPaymentSettings() {
  try {
    const raw = localStorage.getItem(PAY_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_PAYMENT_SETTINGS };
    return { ...DEFAULT_PAYMENT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PAYMENT_SETTINGS };
  }
}

export function savePaymentSettings(updated) {
  const merged = { ...getPaymentSettings(), ...updated };
  localStorage.setItem(PAY_SETTINGS_KEY, JSON.stringify(merged));
  return merged;
}
