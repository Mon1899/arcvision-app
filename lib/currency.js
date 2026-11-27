export const CURRENCIES = {
  EGP: { symbol: 'E£', label: 'Egyptian Pound (EGP)' },
  USD: { symbol: '$', label: 'US Dollar (USD)' },
  EUR: { symbol: '€', label: 'Euro (EUR)' }
};

export function currencySymbol(code) {
  return (CURRENCIES[code] || { symbol: code || '$' }).symbol;
}

export function fmtMoney(n, code) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const neg = v < 0;
  const abs = Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (neg ? '-' : '') + currencySymbol(code) + abs;
}

export function normalizeCurrencyCode(code) {
  if (CURRENCIES[code]) return code;
  if (code === '$') return 'USD';
  if (code === '€') return 'EUR';
  return 'EGP';
}
