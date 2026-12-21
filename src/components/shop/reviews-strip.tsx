import Link from "next/link";
import { shortName } from "@/lib/utils";
import { Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Reveal } from "@/components/motion/reveal";

/**
 * Approved reviews drawn from the whole catalogue, not one product.
 *
 * The per-product section on a product page answers "is this piece good?".
 * This answers "is this shop real?", so it can sit on the homepage, Shop All
 * or About where there's no single product in context.
 */
export async function ReviewsStrip({
  title,
  subtitle,
  count,
  minRating,
  showProduct,
}: {
  title?: string;
  subtitle?: string;
  count: number;
  minRating: number;
  showProduct: boolean;
}) {
  const reviews = await prisma.review.findMany({
    where: { status: "APPROVED", rating: { gte: minRating } },
    orderBy: { createdAt: "desc" },
    take: count,
    include: { product: { select: { name: true, slug: true } } },
  });

  if (reviews.length === 0) return null;

  return (
    <section className="py-14 md:py-24">
      <div className="container">
        {(title || subtitle) && (
          <Reveal className="mb-7 md:mb-10">
            {title && (
              <h2 className="title-serif">{title}</h2>
            )}
            {subtitle && (
              <p className="mt-3 text-muted-foreground">{subtitle}</p>
            )}
          </Reveal>
        )}

        <Reveal className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" stagger={0.05}>
          {reviews.map((r) => (
            <article
              key={r.id}
              className="border-t border-foreground/25 pt-6 flex flex-col gap-3 min-w-0 break-words"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-sm shrink-0">
                    {r.customerName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{r.customerName}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.createdAt.toLocaleDateString("en-PK", {
                        timeZone: "Asia/Karachi",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={
                        i < r.rating
                          ? "h-3.5 w-3.5 fill-foreground text-foreground"
                          : "h-3.5 w-3.5 text-muted-foreground/30"
                      }
                    />
                  ))}
                </div>
              </div>

              {r.title && <p className="font-serif text-[1.375rem] font-medium leading-snug">{r.title}</p>}

              <p className="text-sm text-muted-foreground leading-relaxed flex-1">
                {r.body}
              </p>

              {showProduct && (
                <Link
                  href={`/products/${r.product.slug}`}
                  className="text-xs text-muted-foreground hover:underline truncate"
                >
                  {shortName(r.product.name)}
                </Link>
              )}
            </article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
