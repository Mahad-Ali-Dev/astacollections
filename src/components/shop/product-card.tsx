"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Heart, PlayCircle, Plus } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { formatPrice, getDiscountPercent, shortName } from "@/lib/utils";
import { toast } from "sonner";
import { FadeImage } from "@/components/ui/fade-image";

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number | null;
  sku: string;
  stock: number;
  image?: string;
  /** Optional product video URL (mp4/webm). Plays muted on hover, falls back to image. */
  video?: string | null;
  /** Optional poster image for the video (defaults to `image`). */
  videoPoster?: string | null;
  isFeatured?: boolean;
  /** Second photo, cross-faded in on hover (desktop). */
  hoverImage?: string | null;
  /** True when the product has options (e.g. ring size) that must be picked
   *  on the product page; quick-add then links there instead of adding a
   *  line the order route would reject for the missing option. */
  hasOptions?: boolean;
};

export function ProductCard({ product }: { product: ProductCardData }) {
  const add = useCart((s) => s.add);
  const router = useRouter();
  const [wishlisted, setWishlisted] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const discount = getDiscountPercent(product.price, product.comparePrice);
  const outOfStock = product.stock <= 0;
  const hasVideo = !!product.video;
  // Video takes the hover slot when there is one; otherwise the second photo.
  const hoverImage = !hasVideo ? product.hoverImage : null;
  const href = `/products/${product.slug}`;

  // Hover-to-play (desktop). Mobile users tap through to the detail page where
  // the video plays in the gallery.
  const handleMouseEnter = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    // play() returns a promise on modern browsers; swallow autoplay rejections silently
    v.play().catch(() => {});
  };
  const handleMouseLeave = () => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    v.currentTime = 0;
  };

  const quickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.hasOptions) {
      router.push(href);
      return;
    }
    add({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      image: product.image,
      sku: product.sku,
      stock: product.stock,
    });
    toast.success("Added to bag", { description: product.name });
  };

  return (
    <article className="group flex flex-col">
      <Link href={href} className="block press">
        {/* A thin frame round every photo, so mixed photo backgrounds read as one set. */}
        <div className="border border-border p-1.5 transition-colors group-hover:border-foreground/40 md:p-2.5">
        <div
          className="relative aspect-[4/5] overflow-hidden bg-secondary/60"
          onMouseEnter={hasVideo ? handleMouseEnter : undefined}
          onMouseLeave={hasVideo ? handleMouseLeave : undefined}
        >
          {product.image ? (
            <FadeImage
              src={product.image}
              alt={product.name}
              fill
              sizes="(max-width:768px) 50vw, (max-width:1200px) 33vw, 25vw"
              className={`object-cover transition-all duration-700 ease-out ${
                hoverImage ? "[@media(hover:hover)]:group-hover:opacity-0" : ""
              }`}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground text-xs">
              No image
            </div>
          )}

          {/* Second photo: cross-fades in on hover-capable devices only */}
          {hoverImage && (
            <Image
              src={hoverImage}
              alt=""
              fill
              loading="lazy"
              sizes="(max-width:768px) 50vw, (max-width:1200px) 33vw, 25vw"
              className="hidden [@media(hover:hover)]:block object-cover opacity-0 scale-[1.03] transition-all duration-700 ease-out group-hover:opacity-100 group-hover:scale-100"
            />
          )}

          {/* Hover video — fades over the image on desktop hover */}
          {hasVideo && (
            <video
              ref={videoRef}
              src={product.video!}
              poster={product.videoPoster ?? product.image}
              muted
              loop
              playsInline
              preload="metadata"
              onLoadedData={() => setVideoReady(true)}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 pointer-events-none ${
                videoReady ? "opacity-0 group-hover:opacity-100" : "opacity-0"
              }`}
              aria-hidden="true"
            />
          )}

          {/* Small "Video" badge so customers know there's a clip available */}
          {hasVideo && !outOfStock && (
            <span className="absolute bottom-3 left-3 bg-foreground/85 text-background text-xs font-semibold px-2.5 py-1 rounded-edge flex items-center gap-1 group-hover:opacity-0 transition-opacity">
              <PlayCircle className="h-3 w-3" strokeWidth={2} />
              Video
            </span>
          )}

          {/* Almost every piece is on sale, so the old price sits quietly beside the
              new one and the photo carries no sale badge. */}
          {outOfStock ? (
            <span className="absolute left-3 top-3 rounded-edge bg-foreground px-3 py-1 text-xs font-semibold text-background">
              Sold out
            </span>
          ) : (
            product.isFeatured &&
            !discount && (
              <span className="absolute left-3 top-3 rounded-edge bg-foreground px-3 py-1 text-xs font-semibold text-background">
                Bestseller
              </span>
            )
          )}

          {/* Wishlist heart */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setWishlisted(!wishlisted);
              toast.success(wishlisted ? "Removed from wishlist" : "Added to wishlist");
            }}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            aria-pressed={wishlisted}
            className="absolute top-0 right-0 w-11 h-11 before:absolute before:inset-1.5 before:rounded-full before:bg-background/85 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100 [@media(hover:none)]:opacity-100"
          >
            <Heart
              className={`relative h-4 w-4 transition-colors ${
                wishlisted ? "fill-accent text-accent" : "text-foreground"
              }`}
              strokeWidth={1.6}
            />
          </button>

          {!outOfStock && (
            <>
              {/* Hover devices: slide-up bar. On touch screens an invisible bar
                  used to sit over the photo and add the item by accident. */}
              <button
                type="button"
                onClick={quickAdd}
                aria-label={product.hasOptions ? `Choose options for ${product.name}` : `Quick add ${product.name} to bag`}
                className="absolute bottom-3 left-3 right-3 bg-foreground text-background py-3 text-sm font-medium rounded-edge opacity-0 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0 transition-all duration-400 ease-out hidden [@media(hover:hover)]:flex items-center justify-center gap-2"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                {product.hasOptions ? "Choose options" : "Add to bag"}
              </button>
              {/* Touch screens: a visible round button, clearly separate from the photo tap. */}
              <button
                type="button"
                onClick={quickAdd}
                aria-label={product.hasOptions ? `Choose options for ${product.name}` : `Add ${product.name} to bag`}
                className="[@media(hover:hover)]:hidden absolute bottom-0 right-0 h-11 w-11 before:absolute before:inset-1.5 before:rounded-full before:bg-background/85 text-foreground flex items-center justify-center active:scale-90 transition-transform"
              >
                <ShoppingBag className="relative h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                {!product.hasOptions && (
                  <Plus className="absolute top-2 right-2 h-2 w-2" strokeWidth={3} aria-hidden="true" />
                )}
              </button>
            </>
          )}
        </div>
        </div>
      </Link>

      <div className="mt-3 px-0.5">
        <Link href={href}>
          <h3 className="font-sans text-sm font-normal leading-snug tracking-normal text-foreground/90 line-clamp-3 transition-colors hover:text-accent md:line-clamp-2 md:text-[15px]">
            {shortName(product.name)}
          </h3>
        </Link>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm tabular-nums text-muted-foreground md:text-[15px]">{formatPrice(product.price)}</span>
          {product.comparePrice && product.comparePrice > product.price && (
            <>
              <span className="text-xs tabular-nums text-muted-foreground/80 line-through">{formatPrice(product.comparePrice)}</span>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
