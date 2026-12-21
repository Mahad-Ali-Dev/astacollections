"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, ShoppingBag, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { makeCartKey, useCart } from "@/lib/cart-store";
import { computeBundlePricing } from "@/lib/bundles";
import { formatPrice, shortName } from "@/lib/utils";
import { toast } from "sonner";
import {
  ProductAttributePicker,
  computeAttributesPriceModifier,
  missingRequiredSelections,
  selectedVariantStock,
  type ProductAttribute,
} from "./product-attribute-picker";

export type BundleData = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  discountType: string;
  discountValue: number;
  items: {
    productId: string;
    quantity: number;
    product: {
      id: string;
      name: string;
      slug: string;
      sku: string;
      price: number;
      stock: number;
      isActive?: boolean;
      images: { url: string }[];
      attributes?: ProductAttribute[];
    };
  }[];
};

type BundleItem = BundleData["items"][number];
type Selection = Record<string, string>;

/** One piece the customer gets, with its own size, colour, etc. */
type Piece = { item: BundleItem; index: number; selection: Selection; price: number };

/** False when a required choice has nothing left to choose. */
const hasPickableOptions = (item: BundleItem) =>
  (item.product.attributes ?? []).every(
    (a) => !a.required || a.options.some((o) => typeof o.stock !== "number" || o.stock > 0)
  );

export function BundleSection({
  bundle,
  currentProductId,
  currentSelection,
  onCurrentSelectionChange,
}: {
  bundle: BundleData;
  currentProductId: string;
  /** Options picked for this page's product, shared with the picker above. */
  currentSelection: Selection;
  onCurrentSelectionChange: (next: Selection) => void;
}) {
  const add = useCart((s) => s.add);
  const open = useCart((s) => s.open);
  const rememberBundle = useCart((s) => s.rememberBundle);
  const [adding, setAdding] = useState(false);

  // Per-item selection state — current product locked in
  const [selected, setSelected] = useState<Record<string, boolean>>(
    Object.fromEntries(
      bundle.items.map((i) => [i.productId, true])
    )
  );

  // Options per piece, keyed "productId:index", so a bundle with two of the
  // same ring can hold two sizes. This page's product uses the page's own
  // choice for its first piece.
  const [choices, setChoices] = useState<Record<string, Selection>>({});
  // Set once the customer tries to add with something left to pick.
  const [showMissing, setShowMissing] = useState(false);

  const isPagePiece = (item: BundleItem, index: number) =>
    item.productId === currentProductId && index === 0;
  const piecesOf = (item: BundleItem): Piece[] =>
    Array.from({ length: item.quantity }, (_, index) => {
      const selection = isPagePiece(item, index)
        ? currentSelection
        : choices[`${item.productId}:${index}`] ?? {};
      return {
        item,
        index,
        selection,
        price:
          item.product.price + computeAttributesPriceModifier(item.product.attributes ?? [], selection),
      };
    });
  const choose = ({ item, index }: Piece, next: Selection) =>
    isPagePiece(item, index)
      ? onCurrentSelectionChange(next)
      : setChoices((c) => ({ ...c, [`${item.productId}:${index}`]: next }));
  const missingFor = (p: Piece) => missingRequiredSelections(p.item.product.attributes ?? [], p.selection);

  // Compute current-selection pricing (only over selected items)
  const selectedItems = bundle.items.filter((i) => selected[i.productId]);
  // The saving is for the whole set, so it goes as soon as a piece is unticked.
  const isComplete = selectedItems.length === bundle.items.length;
  const pricing = computeBundlePricing({
    discountType: bundle.discountType,
    discountValue: isComplete ? bundle.discountValue : 0,
    items: selectedItems.flatMap(piecesOf).map((p) => ({
      productId: p.item.productId,
      quantity: 1,
      product: { price: p.price },
    })),
  });
  const allPricing = computeBundlePricing({
    discountType: bundle.discountType,
    discountValue: bundle.discountValue,
    items: bundle.items.flatMap(piecesOf).map((p) => ({
      productId: p.item.productId,
      quantity: 1,
      product: { price: p.price },
    })),
  });

  const unavailable = bundle.items.filter(
    (i) => i.product.stock < i.quantity || i.product.isActive === false || !hasPickableOptions(i)
  );

  const toggle = (productId: string) => {
    if (productId === currentProductId) return; // current product can't be unchecked
    setSelected({ ...selected, [productId]: !selected[productId] });
  };

  /** What stops the bundle being added, in words for the customer, or null. */
  const findProblem = (pieces: Piece[]): string | null => {
    const incomplete = pieces.find((p) => missingFor(p).length > 0);
    if (incomplete) return `${incomplete.item.product.name}: please select ${missingFor(incomplete).join(", ")}`;
    for (const { item } of pieces) {
      for (const attr of item.product.attributes ?? []) {
        for (const o of attr.options) {
          if (typeof o.stock !== "number") continue;
          const wanted = pieces.filter(
            (p) => p.item === item && p.selection[attr.name] === o.value
          ).length;
          if (wanted > o.stock) {
            return `${item.product.name}: only ${o.stock} left in ${attr.name} ${o.value}`;
          }
        }
      }
    }
    return null;
  };

  const addBundle = () => {
    const pieces = selectedItems.flatMap(piecesOf);
    const problem = findProblem(pieces);
    if (problem) {
      setShowMissing(true);
      toast.error(problem);
      return;
    }
    setAdding(true);
    try {
      // The bag takes the saving off its total; the pieces keep their own prices.
      rememberBundle({
        id: bundle.id,
        name: bundle.name,
        discountType: bundle.discountType,
        discountValue: bundle.discountValue,
        items: bundle.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      // Pieces that match go on one line of the bag; different sizes get their own.
      const lines = new Map<string, { piece: Piece; quantity: number }>();
      for (const piece of pieces) {
        const key = makeCartKey(piece.item.productId, piece.selection);
        const line = lines.get(key);
        if (line) line.quantity++;
        else lines.set(key, { piece, quantity: 1 });
      }
      for (const { piece, quantity } of lines.values()) {
        const p = piece.item.product;
        const optionStock = selectedVariantStock(p.attributes ?? [], piece.selection);
        add(
          {
            id: p.id,
            name: p.name,
            slug: p.slug,
            price: piece.price,
            image: p.images[0]?.url,
            sku: p.sku,
            stock: optionStock === null ? p.stock : Math.min(p.stock, optionStock),
          },
          quantity,
          Object.keys(piece.selection).length > 0 ? piece.selection : undefined
        );
      }
      open();
    } finally {
      setAdding(false);
    }
  };

  const selectedCount = selectedItems.length;

  // A set that can't be sold whole can't be sold at the set price either.
  const isUnavailable = unavailable.length > 0;

  return (
    <section className="mt-6 border border-border">
      <header className="px-5 pt-6 pb-1">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="mb-1.5 text-xs text-muted-foreground">Bundle</p>
            <h3 className="font-serif text-[1.75rem] font-medium leading-tight">{bundle.name}</h3>
            {bundle.description && (
              <p className="text-xs text-muted-foreground mt-1 max-w-xl">{bundle.description}</p>
            )}
          </div>
          {allPricing.discount > 0 && (
            <p className="text-sm text-accent">Save {formatPrice(allPricing.discount)}</p>
          )}
        </div>
      </header>

      <div className="divide-y divide-border px-5">
        {bundle.items.map((item) => {
          const isCurrent = item.productId === currentProductId;
          const isSelected = selected[item.productId];
          const lowStock = unavailable.includes(item);
          const pieces = piecesOf(item);
          const attributes = item.product.attributes ?? [];
          return (
            <div
              key={item.productId}
              className={`py-4 transition ${isSelected ? "" : "opacity-55"}`}
            >
            <div className="flex items-center gap-3">
              <button
                onClick={() => toggle(item.productId)}
                disabled={isCurrent || isUnavailable}
                aria-label={isSelected ? "Deselect" : "Select"}
                className={`h-5 w-5 rounded-edge border flex items-center justify-center shrink-0 transition ${
                  isSelected
                    ? "border-foreground bg-foreground text-background"
                    : "border-foreground/40 hover:border-foreground"
                } ${
                  isCurrent || isUnavailable ? "cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                {isSelected && <Check className="h-3.5 w-3.5" />}
              </button>

              <Link
                href={`/products/${item.product.slug}`}
                className="relative w-14 h-14 md:w-16 md:h-16 rounded-edge bg-muted shrink-0 overflow-hidden border"
              >
                {item.product.images[0] && (
                  <Image
                    src={item.product.images[0].url}
                    alt={item.product.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                )}
              </Link>

              <div className="flex-1 min-w-0">
                <Link
                  href={`/products/${item.product.slug}`}
                  className="text-sm hover:text-accent line-clamp-2"
                >
                  {shortName(item.product.name)}
                </Link>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Qty {item.quantity} · {formatPrice(item.product.price)}
                  {isCurrent && (
                    <span className="ml-1">· This item</span>
                  )}
                </p>
                {lowStock && (
                  <p className="text-xs text-destructive">Out of stock</p>
                )}
              </div>

              <p className="text-sm tabular-nums shrink-0">
                {formatPrice(pieces.reduce((sum, p) => sum + p.price, 0))}
              </p>
            </div>

            {attributes.length > 0 && isSelected && !isUnavailable && (
              <div className="mt-3 space-y-4 border-t border-border/70 pt-3">
                {pieces.map((piece) => {
                  const missing = missingFor(piece);
                  return (
                    <div key={piece.index}>
                      {pieces.length > 1 && (
                        <p className="mb-2 text-xs font-medium">Piece {piece.index + 1} of {pieces.length}</p>
                      )}
                      <ProductAttributePicker
                        attributes={attributes}
                        selected={piece.selection}
                        onChange={(next) => choose(piece, next)}
                      />
                      {showMissing && missing.length > 0 && (
                        <p className="mt-2 text-xs text-destructive">Please select {missing.join(", ")}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            </div>
          );
        })}
      </div>

      {/* Pricing summary */}
      <div className="border-t border-border p-5 space-y-4">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Bundle total ({selectedCount} {selectedCount === 1 ? "item" : "items"})</span>
            <span className={`tabular-nums ${pricing.discount > 0 ? "line-through" : ""}`}>{formatPrice(pricing.original)}</span>
          </div>
          {isComplete ? (
            <div className="flex justify-between text-accent">
              <span>Bundle discount</span>
              <span className="tabular-nums">- {formatPrice(pricing.discount)}</span>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Take all {bundle.items.length} pieces to save {formatPrice(allPricing.discount)}.
            </p>
          )}
          <div className="flex justify-between font-semibold text-base pt-1 border-t">
            <span>You pay</span>
            <span className="tabular-nums text-lg">{formatPrice(pricing.final)}</span>
          </div>
        </div>

        <Button
          onClick={addBundle}
          disabled={adding || isUnavailable || selectedCount < 2}
          variant="gold"
          size="lg"
          className="w-full px-4 sm:px-6 text-xs sm:text-sm whitespace-normal sm:whitespace-nowrap"
        >
          {adding ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Adding bundle...
            </>
          ) : isUnavailable ? (
            "Bundle currently unavailable"
          ) : selectedCount < 2 ? (
            "Select at least 2 items"
          ) : pricing.discount <= 0 ? (
            <>
              <ShoppingBag className="h-4 w-4 shrink-0" />
              Add {selectedCount} items to bag
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4 shrink-0" />
              {/* Short label on mobile, full on sm+ */}
              <span className="sm:hidden">Add Bundle · Save {formatPrice(pricing.discount)}</span>
              <span className="hidden sm:inline">Add bundle to bag · save {formatPrice(pricing.discount)}</span>
            </>
          )}
        </Button>
      </div>
    </section>
  );
}
