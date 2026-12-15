// Currency formatting for the booking flow. Tour prices are major units while
// booking snapshots use minor units; both helpers keep the currency code
// explicit instead of assuming USD.

const NUMBER_FORMAT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMajorAmount(amount, currency = 'USD') {
  if (amount === null || amount === undefined || amount === '') return '';

  const value = Number(amount);
  const code = String(currency || 'USD').trim() || 'USD';

  if (!Number.isFinite(value)) return '';

  if (code.toUpperCase() === 'ZIG') {
    return `ZiG ${NUMBER_FORMAT.format(value)}`;
  }

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
    }).format(value);
  } catch (error) {
    return `${code} ${NUMBER_FORMAT.format(value)}`;
  }
}

export function formatMinorAmount(amountMinor, currency = 'USD') {
  if (amountMinor === null || amountMinor === undefined || amountMinor === '') {
    return '';
  }

  const value = Number(amountMinor);

  if (!Number.isFinite(value)) return '';
  return formatMajorAmount(value / 100, currency);
}
