const PAY_SETTINGS_KEY = 'sv_upi_payment_settings_v2';

export const DEFAULT_PAYMENT_SETTINGS = {
  upiId: 'pradeesuji4-2@okaxis',
  merchantName: 'Pradeep Sivakumar',
  bankLabel: 'Bank Of Maharashtra 4581',
  adminWhatsapp: '917845090255',
  adminPhone: '7845090255',
  enableCod: true,
  enableUpi: true,
};

export function getPaymentSettings() {
  try {
    const raw = localStorage.getItem(PAY_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_PAYMENT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PAYMENT_SETTINGS,
      ...parsed,
      upiId: parsed.upiId && parsed.upiId !== 'singaiexpress@okaxis' ? parsed.upiId : 'pradeesuji4-2@okaxis',
      merchantName: parsed.merchantName && parsed.merchantName !== 'SingaiExpress Singampunari' ? parsed.merchantName : 'Pradeep Sivakumar',
    };
  } catch {
    return { ...DEFAULT_PAYMENT_SETTINGS };
  }
}

export function savePaymentSettings(updated) {
  const merged = { ...getPaymentSettings(), ...updated };
  localStorage.setItem(PAY_SETTINGS_KEY, JSON.stringify(merged));
  return merged;
}
