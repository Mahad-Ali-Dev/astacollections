"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Gift } from "lucide-react";
import { useCart, type CartItem } from "@/lib/cart-store";
import { GIFT_MESSAGE_KEY, GIFT_MESSAGE_MAX, isGiftPack } from "@/lib/gift-pack";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice } from "@/lib/utils";

type GiftPack = Omit<CartItem, "key" | "quantity" | "selectedAttributes"> & {
  shortDesc?: string | null;
};

/** "Make it a gift" tick shown in the bag. Renders nothing when there is no
 *  gift pack on sale (see /api/gift-pack). */
export function GiftOption({ className = "" }: { className?: string }) {
  const { items, addGiftPack, setGiftMessage, remove } = useCart();
  const [pack, setPack] = useState<GiftPack | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/gift-pack")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled) setPack(d?.giftPack ?? null);
      })
      .catch(() => {}); // the bag still works without the gift option
    return () => {
      cancelled = true;
    };
  }, []);

  const line = items.find((i) => isGiftPack(i.sku));
  const offer = pack ?? line;
  if (!offer) return null;

  const message = line?.selectedAttributes?.[GIFT_MESSAGE_KEY] ?? "";

  return (
    <div
      className={`border rounded-edge p-4 transition-colors ${
        line ? "border-accent bg-accent/5" : "border-border bg-card"
      } ${className}`}
    >
      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={!!line}
          onChange={() => {
            if (line) remove(line.key);
            else if (pack) {
              const { shortDesc: _shortDesc, ...item } = pack;
              addGiftPack(item);
            }
          }}
          className="h-5 w-5 shrink-0 accent-accent"
        />
        <span className="relative w-12 h-12 rounded-edge bg-secondary overflow-hidden shrink-0 flex items-center justify-center">
          {offer.image ? (
            <Image src={offer.image} alt="" fill sizes="48px" className="object-cover" />
          ) : (
            <Gift className="h-5 w-5 text-accent" />
          )}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-medium">Make it a gift</span>
          <span className="block text-xs text-muted-foreground">
            {pack?.shortDesc || "Gift box + matching carry bag"}
          </span>
        </span>
        <span className="text-sm font-semibold tabular-nums shrink-0">
          {line ? "Added" : `+${formatPrice(offer.price)}`}
        </span>
      </label>

      {line && (
        <div className="mt-3 space-y-1.5">
          <Textarea
            value={message}
            onChange={(e) => setGiftMessage(line.key, e.target.value)}
            maxLength={GIFT_MESSAGE_MAX}
            rows={2}
            aria-label="Gift message (optional)"
            placeholder="Gift message (optional)"
          />
          <p className="text-xs text-muted-foreground">
            Sending it straight to someone? Pay by bank transfer so they aren&apos;t asked for
            cash on delivery.
          </p>
        </div>
      )}
    </div>
  );
}
