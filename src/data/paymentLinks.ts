// The live $175 enrollment fee checkout in Health Star's Stripe (checked Dec 27, 2026). One place, so every pay button uses the same link.
export const ENROLLMENT_FEE_LINK = "https://buy.stripe.com/dRm28k2j1fwx9Kv36X6sw02";

// Old Stripe tuition links being retired (Dec 3, 2026). Buttons using these are hidden on the public site.
export const RETIRED_PAYMENT_LINKS = new Set<string>([
  "https://buy.stripe.com/28E9AM4r9cklg8T9vl6sw01",
  "https://buy.stripe.com/5kQeV61eX4RTe0L6j96sw09",
  "https://buy.stripe.com/6oUdR23n5estf4P7nd6sw05",
  "https://buy.stripe.com/00w7sEg9R701e0Lazp6sw0c",
  "https://buy.stripe.com/eVqaEQ2j1ckl09VbDt6sw04",
  "https://buy.stripe.com/4gM3co9Lt989e0L36X6sw0b",
  "https://buy.stripe.com/4gM4gs9Ltckl8Gr22T6sw03",
  "https://buy.stripe.com/14A6oA9Lt5VX4qb9vl6sw0a",
]);

export function isActivePaymentLink(url?: string | null): boolean {
  if (!url) return false;
  const u = url.trim().replace(/\/+$/, "");
  if (!u) return false;
  return !RETIRED_PAYMENT_LINKS.has(u);
}
