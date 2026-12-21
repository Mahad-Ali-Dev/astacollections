import Link from "next/link";
import { Banknote, Truck, RefreshCcw, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { codLine, deliveryLine, type StorePolicy } from "@/lib/store-policy";

/**
 * Delivery / payment reassurance row. Every figure comes from the admin
 * settings via getStorePolicy(), so it can't contradict what checkout charges.
 */
export function TrustStrip({
  policy,
  className,
  compact = false,
  cards = false,
}: {
  policy: StorePolicy;
  className?: string;
  /** Two-column, smaller variant for narrow spots (cart, checkout sidebar). */
  compact?: boolean;
  /** Raised white cards with a hover lift (home page). */
  cards?: boolean;
}) {
  const items = [
    { icon: Banknote, title: codLine(policy), sub: policy.bankEnabled ? "or bank transfer" : "Pay when it arrives" },
    {
      icon: Truck,
      title: deliveryLine(policy),
      sub: "3–5 working days nationwide",
    },
    { icon: RefreshCcw, title: `${policy.returnDays}-day returns`, sub: "On unworn pieces" },
    { icon: MessageCircle, title: "WhatsApp support", sub: "Ask us before you order" },
  ];
  return (
    <ul
      className={cn(
        "grid gap-x-4 gap-y-4",
        compact ? "grid-cols-2" : "grid-cols-2 md:grid-cols-4",
        className
      )}
      aria-label="Delivery and payment"
    >
      {items.map(({ icon: Icon, title, sub }) => (
        <li
          key={title}
          className={cn(
            "flex items-start gap-3 min-w-0",
            cards &&
              "group/trust border border-border p-4 md:p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(150,90,70,0.45)] motion-reduce:hover:translate-y-0"
          )}
        >
          <span
            className={cn(
              "shrink-0 rounded-full border border-border bg-white text-accent flex items-center justify-center transition-colors duration-300",
              compact ? "h-8 w-8" : "h-10 w-10",
              cards && "bg-secondary"
            )}
            aria-hidden="true"
          >
            <Icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} strokeWidth={1.7} />
          </span>
          <span className="min-w-0">
            <span className={cn("block font-semibold leading-tight", compact ? "text-xs" : "text-sm")}>
              {title}
            </span>
            <span className="block text-xs text-muted-foreground mt-0.5">{sub}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One-line version for the top of listing pages. */
export function TrustLine({ policy, className, centered }: { policy: StorePolicy; className?: string; centered?: boolean }) {
  // Every item draws its "·" in its left padding and the row is pulled left by
  // that padding, so the first item on each wrapped line has its dot clipped.
  // Centred lines wrap on phones, so they drop the dots there and use a gap instead.
  const item = cn(
    "relative before:absolute before:left-[0.6rem] before:content-['·']",
    centered ? "max-md:before:hidden md:pl-6" : "pl-6"
  );
  return (
    <p className={cn("overflow-hidden text-xs text-muted-foreground", className)}>
      <span className={cn("flex flex-wrap gap-y-1", centered ? "justify-center gap-x-4 md:-ml-6 md:gap-x-0" : "-ml-6")}>
        <span className={item}>{codLine(policy)}</span>
        <span className={item}>{deliveryLine(policy)}</span>
        <span className={item}>
          <Link href="/shipping" className="underline underline-offset-2 hover:text-foreground">
            {policy.returnDays}-day returns
          </Link>
        </span>
      </span>
    </p>
  );
}
