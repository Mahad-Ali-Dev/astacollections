import Link from "next/link";
import Image from "next/image";
import { computeBundlePricing } from "@/lib/bundles";
import { formatPrice, shortName } from "@/lib/utils";

type BundleListItem = {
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
      price: number;
      stock: number;
      isActive: boolean;
      images: { url: string }[];
    };
  }[];
};

const Photo = ({ src, sizes, className = "" }: { src?: string; sizes: string; className?: string }) => (
  <span className={`relative block overflow-hidden bg-secondary ${className}`}>
    {src && <Image src={src} alt="" fill sizes={sizes} className="object-cover" />}
  </span>
);

const COLS: Record<number, string> = { 1: "md:grid-cols-2", 2: "md:grid-cols-2" };

/** One large photo leads each bundle; the other pieces sit beside the price as small photos. */
export function BundleStrip({ bundles }: { bundles: BundleListItem[] }) {
  return (
    <ul className={`no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:gap-6 md:overflow-visible md:px-0 md:pb-0 ${COLS[bundles.length] ?? "md:grid-cols-2 lg:grid-cols-3"}`}>
      {bundles.map((b) => {
        const pricing = computeBundlePricing({
          discountType: b.discountType,
          discountValue: b.discountValue,
          items: b.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            product: { price: i.product.price },
          })),
        });
        const soldOut = b.items.some((i) => i.product.stock < i.quantity || !i.product.isActive);
        const linkSlug = b.items[0]?.product.slug;
        return (
          <li key={b.id} className="flex w-[84vw] max-w-[380px] shrink-0 snap-start md:w-auto md:max-w-none">
            <Link
              href={linkSlug ? `/products/${linkSlug}` : "/products"}
              className="press group flex w-full flex-col bg-background"
            >
              <span className="block border border-border p-1.5 transition-colors group-hover:border-foreground/40 md:p-2.5">
                <Photo src={b.items[0]?.product.images[0]?.url} sizes="(max-width:768px) 84vw, 50vw" className={bundles.length < 3 ? "aspect-[4/3]" : "aspect-[5/4]"} />
              </span>

              <span className="flex flex-1 items-start justify-between gap-5 pt-4">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-serif text-[1.625rem] font-medium leading-tight underline-offset-4 group-hover:underline">{b.name}</span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">
                    {b.items.map((i) => shortName(i.product.name) + (i.quantity > 1 ? ` × ${i.quantity}` : "")).join(", ")}
                  </span>
                  <span className="mt-3 flex flex-wrap items-baseline gap-x-2 text-sm md:text-[15px]">
                    <span className="tabular-nums">{formatPrice(pricing.final)}</span>
                    {pricing.discount > 0 && (
                      <span className="text-muted-foreground">Save {formatPrice(pricing.discount)} together</span>
                    )}
                  </span>
                  {soldOut && <span className="mt-1 block text-sm text-muted-foreground">Currently unavailable</span>}
                </span>
                <span className="flex shrink-0 gap-1.5">
                  {b.items.slice(1, 3).map((i) => (
                    <Photo key={i.productId} src={i.product.images[0]?.url} sizes="64px" className="h-14 w-14 md:h-16 md:w-16" />
                  ))}
                  {b.items.length > 3 && (
                    <span className="flex h-14 w-8 items-center justify-center text-sm text-muted-foreground md:h-16">+{b.items.length - 3}</span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
