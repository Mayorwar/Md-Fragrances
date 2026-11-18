import { BRAND_CONFIG } from "@/config/brand";

/**
 * Format an amount in Nigerian Naira (₦)
 * e.g. 25000 -> "₦25,000"
 */
export function formatNaira(amount: number | string, includeDecimals = false): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return `${BRAND_CONFIG.currency.symbol}0`;

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  })
    .format(num)
    .replace("NGN", BRAND_CONFIG.currency.symbol);
}

/**
 * Format standard human readable date
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/**
 * Standardize Nigerian phone number to e.164 (234...) format
 */
export function normalizeNigerianPhone(phone: string): string {
  const clean = phone.replace(/[^0-9]/g, "");
  if (clean.startsWith("0") && clean.length === 11) {
    return `234${clean.slice(1)}`;
  }
  if (clean.startsWith("234") && clean.length === 13) {
    return clean;
  }
  return clean;
}
