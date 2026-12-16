export function formatPrice(priceCents: number, currency = "KES"): string {
  const major = priceCents / 100;
  const formatted = new Intl.NumberFormat("en-KE", {
    minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(major);

  return `${currency} ${formatted}`;
}
