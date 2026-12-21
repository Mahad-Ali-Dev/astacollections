type BundleItemLite = {
  productId: string;
  quantity: number;
  product: { price: number };
};

type BundleLite = {
  discountType: string;
  discountValue: number;
  items: BundleItemLite[];
};

export function computeBundlePricing(bundle: BundleLite) {
  const original = bundle.items.reduce(
    (sum, i) => sum + i.product.price * i.quantity,
    0
  );
  let discount =
    bundle.discountType === "PERCENTAGE"
      ? (original * bundle.discountValue) / 100
      : bundle.discountValue;
  // Whole rupees, so the figure shown is exactly the figure charged.
  discount = Math.min(Math.round(discount), original);
  const final = Math.max(0, original - discount);
  const percent = original > 0 ? Math.round((discount / original) * 100) : 0;
  return { original, discount, final, percent };
}

// ───────────────────────────────────────────────────────────
//  Bundle discount for a bag or an order
//
//  The bag shows it and the order route charges it, both through
//  findBundleSavings(), so the two can't disagree. A bundle's discount
//  applies whenever every piece of it is present in the full quantity.
//  It is worked out from the products themselves: nothing the browser
//  sends says "this is a bundle".
// ───────────────────────────────────────────────────────────

export type BundleRule = {
  id: string;
  name: string;
  discountType: string;
  discountValue: number;
  items: { productId: string; quantity: number }[];
};

export type BundleLine = { productId: string; quantity: number; price: number };

export type BundleSaving = { id: string; name: string; times: number; discount: number };

export const totalBundleSaving = (savings: BundleSaving[]) =>
  savings.reduce((sum, s) => sum + s.discount, 0);

/** "Statement Pair" or "Statement Pair ×2, Everyday Set" */
export const bundleSavingNames = (savings: BundleSaving[]) =>
  savings.map((s) => (s.times > 1 ? `${s.name} ×${s.times}` : s.name)).join(", ");

export function findBundleSavings(lines: BundleLine[], bundles: BundleRule[]): BundleSaving[] {
  const usable = bundles.filter((b) => b.items.length >= 2 && b.items.every((i) => i.quantity > 0));

  // A piece counts towards one bundle only. When bundles share a piece the
  // order they are tried in matters, so try both sensible orders and keep the
  // one that saves the customer more.
  const pieces = (b: BundleRule) => b.items.reduce((n, i) => n + i.quantity, 0);
  const worth = new Map(usable.map((b) => [b.id, totalBundleSaving(applyInOrder(lines, [b], 1))]));
  const biggestFirst = [...usable].sort((a, b) => worth.get(b.id)! - worth.get(a.id)!);
  const smallestFirst = [...biggestFirst].sort((a, b) => pieces(a) - pieces(b));

  const first = applyInOrder(lines, biggestFirst);
  const second = applyInOrder(lines, smallestFirst);
  return totalBundleSaving(second) > totalBundleSaving(first) ? second : first;
}

function applyInOrder(lines: BundleLine[], bundles: BundleRule[], maxTimes = Infinity): BundleSaving[] {
  const pool = lines.map((l) => ({ ...l }));
  const savings: BundleSaving[] = [];

  for (const b of bundles) {
    let times = 0;
    let discount = 0;
    while (times < maxTimes) {
      const complete = b.items.every(
        (i) =>
          pool.reduce((n, l) => (l.productId === i.productId ? n + l.quantity : n), 0) >= i.quantity
      );
      if (!complete) break;

      const taken: { productId: string; quantity: number; product: { price: number } }[] = [];
      for (const i of b.items) {
        let need = i.quantity;
        for (const l of pool) {
          if (need === 0) break;
          if (l.productId !== i.productId || l.quantity === 0) continue;
          const quantity = Math.min(need, l.quantity);
          l.quantity -= quantity;
          need -= quantity;
          taken.push({ productId: l.productId, quantity, product: { price: l.price } });
        }
      }
      discount += computeBundlePricing({ ...b, items: taken }).discount;
      times++;
    }
    if (discount > 0) savings.push({ id: b.id, name: b.name, times, discount });
  }
  return savings;
}
