export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "AED",
  "AUD",
  "BRL",
  "CAD",
  "CHF",
  "DKK",
  "EGP",
  "INR",
  "JPY",
  "KES",
  "MAD",
  "MXN",
  "NGN",
  "NOK",
  "NZD",
  "PKR",
  "PLN",
  "QAR",
  "SAR",
  "SEK",
  "SGD",
  "THB",
  "TRY",
  "ZAR",
];

export function formatMoney(amount: number, currency = "USD"): string {
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    // Show cents only when there are any, and always both digits.
    ...(whole && { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
  }).format(amount);
}

/** "$1,000 – $5,000", "From $1,000", "Up to $5,000", or null when neither end is set. */
export function formatMoneyRange(
  from: number | null,
  to: number | null,
  currency?: string,
): string | null {
  if (from && to) return `${formatMoney(from, currency)} – ${formatMoney(to, currency)}`;
  if (from) return `From ${formatMoney(from, currency)}`;
  if (to) return `Up to ${formatMoney(to, currency)}`;
  return null;
}

/** Turns the text of a number input into a value for the database. */
export function parseAmount(text: string): number | null {
  const amount = Number(text);
  return text.trim() === "" || !Number.isFinite(amount) ? null : amount;
}
