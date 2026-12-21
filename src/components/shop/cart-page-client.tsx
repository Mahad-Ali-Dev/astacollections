"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  Lock,
  RefreshCcw,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { useEffect } from "react";
import { useCart } from "@/lib/cart-store";
import { useCartRevalidate } from "@/lib/use-cart-revalidate";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ProductCard, type ProductCardData } from "./product-card";
import { formatPrice } from "@/lib/utils";
import { bundleSavingNames, totalBundleSaving } from "@/lib/bundles";
import { GiftOption } from "./gift-option";
import { isGiftPack } from "@/lib/gift-pack";

export type CartShippingInfo = {
  fee: number;
  freeThreshold: number;
  deliveryLine: string;
  codLine: string;
  returnDays: number;
};

export function CartPageClient({
  recommended,
  shipping,
}: {
  recommended: ProductCardData[];
  /** Display-only delivery terms from the admin settings (checkout computes the charge). */
  shipping: CartShippingInfo;
}) {
  const { items, remove, setQty, subtotal, clear, bundleSavings: getBundleSavings } = useCart();
  const syncCart = useCartRevalidate();

  // Reconcile prices/stock with the server on load so the bag reflects current
  // product prices, not what they were when the items were added.
  useEffect(() => {
    syncCart();
  }, [syncCart]);

  // Was hardcoded to 5,000 after the store's threshold had moved, so the bar
  // asked shoppers to spend more than they needed to.
  const FREE_SHIP_THRESHOLD = shipping.freeThreshold;
  const showFreeShipBar = shipping.fee > 0 && FREE_SHIP_THRESHOLD > 0;
  const fullPrice = subtotal();
  const bundleSavings = getBundleSavings();
  const bundleDiscount = totalBundleSaving(bundleSavings);
  const sub = fullPrice - bundleDiscount;
  const remaining = Math.max(0, FREE_SHIP_THRESHOLD - sub);
  const progress = showFreeShipBar ? Math.min(100, (sub / FREE_SHIP_THRESHOLD) * 100) : 100;

  if (items.length === 0) {
    return <EmptyCart recommended={recommended} />;
  }

  return (
    <>
      {/* Page banner */}
      <section className="bg-background border-b">
        <div className="container py-8 text-center md:py-12">
          <Link
            href="/products"
            className="text-xs text-accent font-medium inline-flex items-center gap-1 hover:gap-2 transition-all"
          >
            <ArrowLeft className="h-3 w-3" />
            Continue Shopping
          </Link>
          <h1 className="display-1 mt-3">Your Bag</h1>
          <p className="text-muted-foreground mt-2">
            {items.length} {items.length === 1 ? "piece" : "pieces"}
          </p>
        </div>
      </section>

      <div className="container py-8 md:py-12">
        {/* Free shipping bar */}
        {showFreeShipBar && (
        <div className="border border-border rounded-edge p-4 mb-8 max-w-3xl">
          {remaining > 0 ? (
            <p className="text-sm flex items-center gap-2">
              <Truck className="h-4 w-4 text-accent" />
              <span>
                Add <strong>{formatPrice(remaining)}</strong> more for free delivery.
              </span>
            </p>
          ) : (
            <p className="text-sm flex items-center gap-2 text-green-700">
              <Sparkles className="h-4 w-4" />
              Your order has free delivery.
            </p>
          )}
          <div className="mt-2 h-1.5 bg-accent/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-foreground transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-8 lg:gap-12">
          {/* ITEMS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground">
                {items.length} {items.length === 1 ? "Item" : "Items"}
              </p>
              <button
                onClick={clear}
                className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1"
              >
                <Trash2 className="h-3 w-3" />
                Clear bag
              </button>
            </div>

            {items.map((item) => (
              <article
                key={item.key}
                className="group flex gap-4 border-b border-border py-5 md:gap-6"
              >
                <Link
                  href={`/products/${item.slug}`}
                  className="relative h-32 w-24 border border-border bg-muted md:h-40 md:w-32 shrink-0 overflow-hidden"
                >
                  {item.image && (
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="128px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/products/${item.slug}`}
                    className="font-medium hover:text-accent line-clamp-2"
                  >
                    {item.name}
                  </Link>
                                    {!isGiftPack(item.sku) && item.selectedAttributes && Object.keys(item.selectedAttributes).length > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {Object.entries(item.selectedAttributes).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                    </p>
                  )}
                  <p className="font-semibold mt-2 tabular-nums">{formatPrice(item.price)}</p>

                  <div className="flex items-center justify-between mt-3 gap-3 flex-wrap">
                    <div className="flex items-center border rounded-edge bg-background">
                      <button
                        onClick={() => setQty(item.key, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="px-3 py-2 disabled:opacity-30 hover:bg-muted rounded-l-lg transition-colors"
                        aria-label="Decrease"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-3 text-sm font-semibold tabular-nums min-w-[2.5rem] text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => setQty(item.key, item.quantity + 1)}
                        disabled={item.quantity >= item.stock}
                        className="px-3 py-2 disabled:opacity-30 hover:bg-muted rounded-r-lg transition-colors"
                        aria-label="Increase"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    {item.stock < 5 && (
                      <span className="text-xs text-amber-700 font-medium">
                        Only {item.stock} left
                      </span>
                    )}
                    <button
                      onClick={() => remove(item.key)}
                      className="text-sm text-muted-foreground hover:text-destructive flex items-center gap-1.5 ml-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
                <div className="text-right shrink-0 hidden sm:block">
                  <p className="font-semibold tabular-nums">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              </article>
            ))}

            <GiftOption />
          </div>

          {/* SUMMARY */}
          <aside className="lg:sticky lg:top-32 h-fit space-y-4">
            <div className="bg-secondary p-6 space-y-4 md:p-8">
              <h2 className="text-3xl">Order Summary</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Subtotal ({items.reduce((n, i) => n + i.quantity, 0)} items)
                  </span>
                  <span className="tabular-nums font-medium">{formatPrice(fullPrice)}</span>
                </div>
                {bundleDiscount > 0 && (
                  <div className="flex justify-between gap-4 font-medium text-green-700">
                    <span>Bundle discount ({bundleSavingNames(bundleSavings)})</span>
                    <span className="whitespace-nowrap tabular-nums">- {formatPrice(bundleDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping</span>
                  <span>Calculated at checkout</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Coupon</span>
                  <span>Add code at checkout</span>
                </div>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold text-base">
                <span>Estimated total</span>
                <span className="tabular-nums">{formatPrice(sub)}</span>
              </div>
              <Link href="/checkout" className="block">
                <Button variant="gold" size="xl" className="w-full">
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/products" className="block">
                <Button variant="outline" className="w-full">
                  Continue Shopping
                </Button>
              </Link>
              <p className="text-xs text-muted-foreground text-center pt-2 flex items-center justify-center gap-1.5">
                <Lock className="h-3 w-3" />
                Secure checkout · COD or Bank Transfer
              </p>
            </div>

            <div className="px-6 py-2 text-sm space-y-3 md:px-8">
              <div className="flex items-start gap-3">
                <Truck className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <p className="text-muted-foreground">{shipping.deliveryLine}</p>
              </div>
              <div className="flex items-start gap-3">
                <RefreshCcw className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <p className="text-muted-foreground">{shipping.returnDays}-day returns on unworn pieces</p>
              </div>
              <div className="flex items-start gap-3">
                <Lock className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <p className="text-muted-foreground">{shipping.codLine}</p>
              </div>
            </div>
          </aside>
        </div>

        {/* RECOMMENDED */}
        {recommended.length > 0 && (
          <section className="mt-20">
            <div className="flex items-end justify-between mb-8 flex-wrap gap-4">
              <div>
                <h2 className="title-serif">You may also like</h2>
              </div>
            </div>
            <div className="product-grid">
              {recommended.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function EmptyCart({ recommended }: { recommended: ProductCardData[] }) {
  return (
    <>
      <div className="container py-16 md:py-24 text-center max-w-xl">
        <h1 className="display-1 mb-3">
          Your bag is empty
        </h1>
        <p className="text-muted-foreground mb-8 text-pretty">
          Have a look at our bestsellers below.
        </p>
        <div className="flex justify-center gap-3 flex-wrap">
          <Link href="/products">
            <Button variant="gold" size="lg">
              Shop all jewellery
            </Button>
          </Link>
          <Link href="/category/bestsellers">
            <Button variant="outline" size="lg">View Bestsellers</Button>
          </Link>
        </div>
      </div>

      {recommended.length > 0 && (
        <section className="container pb-20">
          <div className="text-center mb-10">
            <h2 className="title-serif">Bestsellers</h2>
          </div>
          <div className="product-grid">
            {recommended.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
