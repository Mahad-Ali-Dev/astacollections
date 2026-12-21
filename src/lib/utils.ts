import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SYMBOL = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL ?? "Rs.";

export function formatPrice(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return `${SYMBOL} 0`;
  return `${SYMBOL} ${Math.round(value).toLocaleString("en-PK")}`;
}

/**
 * A product's name without the parts every piece shares ("Stainless Steel",
 * "Adjustable", the store name), for cards. The product page, bag, order and
 * search engines keep the full name.
 */
export function shortName(name: string): string {
  const pearl = /^\s*mother of pearl rings:?\s+/i.test(name);
  let s = name
    .replace(/^\s*asta collections?:\s*/i, "")
    .replace(/^\s*mother of pearl rings:?\s+/i, "")
    .replace(/stainless steel/gi, " ")
    .replace(/\badjustable\b/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/[\s.]+$/, "")
    .trim();
  if (pearl && !/\bring\b/i.test(s)) s += " Ring";
  return s || name.trim();
}

// Always Pakistan time: the server runs in UTC, so without this late-night
// dates render a day early and then change in the browser.
const TIME_ZONE = "Asia/Karachi";

export function formatDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-PK", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-PK", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function generateOrderNumber(): string {
  const ts = Date.now().toString().slice(-8);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ASTA-${ts}-${rand}`;
}

export function generateSku(prefix = "ASTA"): string {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

export function calculateDiscount(
  subtotal: number,
  coupon: {
    discountType: string;
    discountValue: number;
    maxDiscount?: number | null;
    minOrder?: number | null;
  } | null
): number {
  if (!coupon) return 0;
  if (coupon.minOrder && subtotal < coupon.minOrder) return 0;
  let discount =
    coupon.discountType === "PERCENTAGE"
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;
  if (coupon.maxDiscount && discount > coupon.maxDiscount) discount = coupon.maxDiscount;
  return Math.min(discount, subtotal);
}

export function getEffectivePrice(price: number, comparePrice?: number | null): number {
  return price;
}

export function getDiscountPercent(price: number, comparePrice?: number | null): number {
  if (!comparePrice || comparePrice <= price) return 0;
  return Math.round(((comparePrice - price) / comparePrice) * 100);
}

/**
 * End-of-day in 2 days from now — a default offer deadline.
 * Safe to call from both server and client components.
 */
export function defaultOfferEndsAt(): string {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  d.setHours(23, 59, 59, 0);
  return d.toISOString();
}
