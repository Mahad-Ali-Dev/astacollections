import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { CollectionGrid } from "@/components/shop/collection-grid";
import { Hero, type HeroSlide } from "@/components/shop/hero";
import { selectDistinctReviews } from "@/lib/review-selection";
import { OfferBand } from "@/components/shop/offer-band";
import { HomeReviews, type HomeReview } from "@/components/shop/home-reviews";
import { guideProducts } from "@/lib/guide-data";
import { ProductCard, type ProductCardData } from "@/components/shop/product-card";
import { EditTiles } from "@/components/shop/edit-tiles";
import { FullBanner } from "@/components/shop/banners";
import { Marquee } from "@/components/shop/marquee";
import { LIFESTYLE } from "@/lib/lifestyle-images";
import { DarkPicks } from "@/components/shop/dark-picks";
import { BundleStrip } from "@/components/shop/bundle-strip";
import { getSettings } from "@/lib/settings";
import { SectionSlot } from "@/components/shop/section-slot";
import { codLine, deliveryLine, getStorePolicy, syncDeliveryAmount } from "@/lib/store-policy";
import { COLLECTION_COPY } from "@/lib/collection-copy";
import { pageMeta, SITE } from "@/lib/seo";
import { formatPrice } from "@/lib/utils";

// Built once and reused; admin saves and orders expire it at once
// (src/lib/storefront.ts). This is only the daily backstop.
export const revalidate = 86400;

export const metadata = pageMeta({
  title: "Asta Collections: Stainless Steel Jewellery Online in Pakistan",
  description: SITE.description,
  path: "/",
  absoluteTitle: true,
});

// Rings shot on black, for the dark section: the photo to use, by product slug.
// A ring that is hidden or sold out drops out; under three, the section hides.
const DARK_PICKS: [slug: string, image: string][] = [
  ["gilded-lattice-stainless-steel-adjustable-ring", "https://ik.imagekit.io/y9rpe3s0k/uploads/1779391571717-8ic0ee.png"],
  ["celestial-sunburst-stainless-steel-adjustable-ring", "https://ik.imagekit.io/y9rpe3s0k/uploads/1779391942908-vcwfvi.png"],
  ["golden-ripple-stainless-steel-adjustable-ring", "https://ik.imagekit.io/y9rpe3s0k/uploads/1779392024064-yc9q8e.png"],
  ["iridescent-orbit-stainless-steel-adjustable-ring", "https://ik.imagekit.io/y9rpe3s0k/uploads/1779391695523-tpenfn.png"],
];

// Photos for the "how you wear it" tiles. If a product is removed, the matching
// collection's own image is used instead.
const PHOTO_PICKS = {
  rings: { slug: "midnight-sapphire-radiance-stone-ring", image: 0 },
  couple: { slug: "asta-enchanted-antler-stainless-steel-couples-ring-set", image: 4 },
};

const GRID_TILES = ["rings", "couple-rings", "pendant", "earrings", "bracelets", "hand-cuff"];
// Shorter than the collection page headings, to fit under a small photo.
const GRID_LABELS: Record<string, string> = { pendant: "Pendants & Sets", "hand-cuff": "Handcuffs" };

export default async function HomePage() {
  const [categoriesWithCount, latestProducts, featured, bundles, settings, reviewPool, policy, giftPicks, darkProducts, forHer, pickProducts] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: true, extraProducts: true } } },
    }),
    prisma.product.findMany({
      // Gift wrapping is an add-on, not a new piece.
      where: { isActive: true, category: { slug: { not: "gifts" } } },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 2 }, _count: { select: { attributes: true } } },
      take: 10,
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      where: { isActive: true, isFeatured: true },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 2 }, _count: { select: { attributes: true } } },
      take: 20,
      orderBy: { createdAt: "desc" },
    }),
    prisma.bundle.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 12,
      include: {
        items: {
          orderBy: { sortOrder: "asc" },
          include: {
            product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 2 }, _count: { select: { attributes: true } } } },
          },
        },
      },
    }),
    getSettings(),
    // Approved 4-5 star reviews for the home review block (de-duplicated below).
    prisma.review.findMany({
      where: { status: "APPROVED", rating: { gte: 4 } },
      orderBy: { createdAt: "desc" },
      take: 1000,
      select: {
        id: true,
        customerName: true,
        rating: true,
        body: true,
        verified: true,
        product: {
          select: {
            name: true,
            slug: true,
            isActive: true,
            images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
          },
        },
      },
    }),
    getStorePolicy(),
    guideProducts(["zircon-rings", "studs", "pendant", "enamel-rings", "hand-cuff", "couple-rings"], 2000, 12),
    prisma.product.findMany({
      where: { isActive: true, stock: { gt: 0 }, slug: { in: DARK_PICKS.map(([slug]) => slug) } },
      select: { name: true, slug: true, price: true },
    }),
    guideProducts(["pendant", "studs", "bracelets", "mother-pearl-rings"], undefined, 12),
    prisma.product.findMany({
      where: { slug: { in: Object.values(PHOTO_PICKS).map((x) => x.slug) }, isActive: true },
      select: { slug: true, images: { orderBy: { sortOrder: "asc" }, select: { url: true } } },
    }),
  ]);

  // The welcome offer comes from the real coupon record, so its terms (and
  // a countdown, only when the admin set an expiry) can't drift.
  const now = new Date();
  // The announcement-code setting is often left blank; WELCOME10 is the code
  // the home page has always promoted. Either way it must match a live coupon.
  const offerCode = (settings.announcementCode || "WELCOME10").trim().toUpperCase();
  const offerCoupon = offerCode
    ? await prisma.coupon.findFirst({
        where: {
          code: offerCode,
          isActive: true,
          OR: [{ startsAt: null }, { startsAt: { lte: now } }],
          AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }],
        },
        select: { code: true, discountType: true, discountValue: true, minOrder: true, maxDiscount: true, expiresAt: true },
      })
    : null;

  // No two cards show the same text (see review-selection.ts). Reviews are shown
  // whole or not at all; the text is never edited.
  const homeReviews: HomeReview[] = selectDistinctReviews(
    reviewPool.filter((r) => {
      const len = r.body.trim().length;
      return len >= 30 && len <= 260 && r.product?.isActive;
    }),
    9
  ).map((r) => ({
    id: r.id,
    name: r.customerName,
    rating: r.rating,
    body: r.body.trim(),
    verified: r.verified,
    product: r.product ? { name: r.product.name, slug: r.product.slug, image: r.product.images[0]?.url ?? null } : null,
  }));

  const toCard = (p: (typeof latestProducts)[number]): ProductCardData => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    comparePrice: p.comparePrice,
    sku: p.sku,
    stock: p.stock,
    image: p.images[0]?.url,
    hoverImage: p.images[1]?.url,
    hasOptions: p._count.attributes > 0,
    video: p.videoUrl,
    videoPoster: p.videoPoster,
    isFeatured: p.isFeatured,
  });

  const countOf = (id: string): number => {
    const c = categoriesWithCount.find((x) => x.id === id);
    if (!c) return 0;
    const own = c._count.products + c._count.extraProducts;
    return own + categoriesWithCount.filter((x) => x.parentId === id).reduce((n, x) => n + countOf(x.id), 0);
  };
  const gridCollections = categoriesWithCount
    .filter((c) => c.slug !== "bestsellers")
    .map((c) => ({
      // Some category names in the database are slugs ("couple-rings").
      name: GRID_LABELS[c.slug] ?? COLLECTION_COPY[c.slug]?.h1 ?? c.name.trim(),
      slug: c.slug,
      image: c.image ?? "",
      productCount: countOf(c.id),
    }))
    .filter((c) => c.productCount > 0);
  // The newest pieces are often featured too: don't show them in both rows.
  const isNew = new Set(latestProducts.map((p) => p.id));
  const others = featured.filter((p) => !isNew.has(p.id));
  // Only four show, so pieces that can be bought come first.
  const bestsellers = [...(others.length >= 4 ? others : featured)].sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0)).slice(0, 4);

  const shownAsBest = new Set(bestsellers.map((p) => p.id));
  const inStockFirst = (a: { stock: number }, b: { stock: number }) => Number(b.stock > 0) - Number(a.stock > 0);
  const featuredPieces = others.filter((p) => !shownAsBest.has(p.id)).sort(inStockFirst).slice(0, 8);
  // The two gift rows sit together, so a piece shows in one of them only.
  const inGifts = new Set(giftPicks.map((p) => p.id));
  const setPicks = forHer.filter((p) => !inGifts.has(p.id));

  const catImage = (slug: string) => categoriesWithCount.find((c) => c.slug === slug)?.image ?? "";
  const pick = (k: keyof typeof PHOTO_PICKS) => {
    const images = pickProducts.find((x) => x.slug === PHOTO_PICKS[k].slug)?.images;
    const inHero = [settings.hero1Image, settings.hero2Image, settings.hero3Image];
    return [images?.[PHOTO_PICKS[k].image]?.url, images?.[0]?.url].find((url) => url && !inHero.includes(url));
  };

  // The large tiles, in order; a tile needs a photo. Everything else is a link below them.
  const collectionTiles = GRID_TILES.flatMap((slug) => gridCollections.filter((c) => c.slug === slug && c.image));
  const moreCollections = gridCollections
    .filter((c) => !collectionTiles.includes(c))
    .sort((a, b) => b.productCount - a.productCount);

  // Slides come from Admin -> Site content.
  const heroSlides: HeroSlide[] = [
    {
      title: settings.hero1Title,
      titleAccent: settings.hero1Accent,
      description: settings.hero1Description,
      cta: { label: settings.hero1CtaLabel, href: settings.hero1CtaHref },
      image: settings.hero1Image,
    },
    {
      title: settings.hero2Title,
      titleAccent: settings.hero2Accent,
      description: settings.hero2Description,
      cta: { label: settings.hero2CtaLabel, href: settings.hero2CtaHref },
      image: settings.hero2Image,
    },
    {
      title: settings.hero3Title,
      titleAccent: settings.hero3Accent,
      description: settings.hero3Description,
      cta: { label: settings.hero3CtaLabel, href: settings.hero3CtaHref },
      image: settings.hero3Image,
    },
  ].filter((s) => s.image && s.title);
  // Only bundles that can be bought today; the shop pages still list the rest.
  const openBundles = bundles.filter((b) => b.items.every((i) => i.product.isActive && i.product.stock >= i.quantity)).slice(0, 3);
  // Slides 1 and 2 are the hero pair; slide 3 sits beside the bestsellers.
  const feature = heroSlides[2];
  const darkPicks = DARK_PICKS.flatMap(([slug, image]) => darkProducts.filter((p) => p.slug === slug).map((p) => ({ ...p, image })));
  const offer = offerCoupon
    ? {
        code: offerCoupon.code,
        headline:
          offerCoupon.discountType === "PERCENTAGE"
            ? `${offerCoupon.discountValue}% off your first order`
            : `${formatPrice(offerCoupon.discountValue)} off your first order`,
        terms: [
          offerCoupon.minOrder ? `On orders of ${formatPrice(offerCoupon.minOrder)} or more` : null,
          offerCoupon.maxDiscount && offerCoupon.discountType === "PERCENTAGE"
            ? `up to ${formatPrice(offerCoupon.maxDiscount)} off`
            : null,
          "apply the code at checkout.",
        ]
          .filter(Boolean)
          .join(", ")
          .replace(/^./, (c) => c.toUpperCase()),
        expiresAt: offerCoupon.expiresAt ? offerCoupon.expiresAt.toISOString() : null,
      }
    : null;

  return (
    <>
      <Hero slides={heroSlides} />
      <Marquee
        phrases={settings.marqueePhrases
          .split("|")
          .map((p) => syncDeliveryAmount(p.trim(), policy.freeShippingThreshold))
          .filter(Boolean)}
      />

      <SectionSlot page="home" slot="hero" />
      <SectionSlot page="home" slot="pillars" />

      <section className="container py-14 md:py-24">
        <div className="mb-8 md:mb-12">
          <h2 className="title-serif">Discover your style</h2>
          <h1 className="mt-3 font-sans text-base text-muted-foreground">Stainless steel jewellery, made to be worn every day</h1>
        </div>
        <CollectionGrid tiles={collectionTiles} more={moreCollections} />
      </section>

      <SectionSlot page="home" slot="collections" />

      {/* Only while the coupon in settings is active */}
      {offer && <OfferBand {...offer} />}

      <SectionSlot page="home" slot="offer" />

      {bestsellers.length > 0 && (
        <section className="container py-14 md:py-24">
          <RowHeader title="Bestsellers" link={{ href: "/products", label: "Shop all" }} />
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-6">
            <ul className={`grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-6 ${feature ? "" : "lg:col-span-2 lg:grid-cols-4"}`}>
              {bestsellers.map((p) => (
                <li key={p.id}><ProductCard product={toCard(p)} /></li>
              ))}
            </ul>
            {feature && (
              <Link href={feature.cta.href?.trim() || "/products"} className="group relative -mx-4 block min-h-[480px] overflow-hidden bg-secondary text-[#fbf7f1] md:mx-0">
                <Image src={feature.image} alt="" fill sizes="(max-width:1024px) 130vw, 60vw" className="object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]" />
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#241711]/70 to-transparent to-55%" />
                <span className="absolute inset-x-0 bottom-0 p-6 md:p-10">
                  <span className="title-serif block">{`${feature.title} ${feature.titleAccent}`.trim()}</span>
                  <span className="mt-3 inline-block text-sm underline decoration-1 underline-offset-[6px] group-hover:no-underline">{feature.cta.label.trim() || "Shop now"}</span>
                </span>
              </Link>
            )}
          </div>
        </section>
      )}

      <SectionSlot page="home" slot="bestsellers" />

      <DarkPicks picks={darkPicks} />

      {(giftPicks.length > 0 || setPicks.length > 0) && (
        <div className="container space-y-14 py-14 md:space-y-24 md:py-24">
          {giftPicks.length > 0 && (
            <PhotoRow
              photo={LIFESTYLE.giftBoxes}
              title="Gifts under Rs. 2,000"
              line="Adjustable rings, stud sets and pendant sets that are easy to give, with cash on delivery."
              link={{ href: "/guides/jewellery-gift-ideas-for-her-under-2000", label: "Gift guide" }}
              products={giftPicks.map(toCard)}
            />
          )}
          {setPicks.length > 0 && (
            <PhotoRow
              flip
              photo={LIFESTYLE.bouquetHeld}
              title="Sets, studs & sparkle"
              line="Pendant and earring sets, multi-pair studs and bracelets in gold and silver tones."
              link={{ href: "/category/pendant", label: "Shop sets" }}
              products={setPicks.map(toCard)}
            />
          )}
        </div>
      )}

      <EditTiles
        tiles={[
          { title: "Sets that are ready to gift", line: "Necklace and earring sets in gold and silver tones.", cta: "Shop gift sets", href: "/category/pendant", image: catImage("pendant") },
          { title: "Rings for every day", line: "Zircon, enamel and charm rings, most of them adjustable.", cta: "Shop rings", href: "/category/rings", image: pick("rings") ?? catImage("rings") },
          { title: "Couple rings, made to match", line: "Matching sets for promises, nikkahs and anniversaries.", cta: "Shop couple rings", href: "/category/couple-rings", image: pick("couple") ?? catImage("couple-rings") },
        ].filter((t) => t.image)}
      />

      <SectionSlot page="home" slot="dual-banner" />
      <SectionSlot page="home" slot="full-banner" />

      {openBundles.length > 0 && (
        <section className="container py-14 md:py-24">
          <RowHeader title="Curated bundles" />
          <BundleStrip bundles={openBundles} />
        </section>
      )}

      <SectionSlot page="home" slot="bundles" />

      <HomeReviews reviews={homeReviews} />

      <SectionSlot page="home" slot="testimonials" />

      {featuredPieces.length > 0 && (
        <ProductRow title="Featured pieces" link={{ href: "/products", label: "Shop all" }} products={featuredPieces.map(toCard)} />
      )}

      <SectionSlot page="home" slot="featured" />

      <FullBanner
        title="Quality you can feel"
        description={`Stainless steel made for everyday wear, cash on delivery anywhere in Pakistan, and a ${policy.returnDays}-day return window if something isn't right.`}
        cta={{ label: "Read our story", href: "/about" }}
        image={settings.bannerPromiseImage}
        imagePosition="right"
        variant="dark"
      />

      <SectionSlot page="home" slot="promise" />

      {latestProducts.length > 0 && (
        <ProductRow title="New in" link={{ href: "/products", label: "Shop all" }} products={latestProducts.map(toCard)} />
      )}

      {/* How buying works, in words: the real terms from Settings. */}
      <section className="border-t border-border">
        <ul className="container grid grid-cols-2 gap-x-6 gap-y-3 py-8 text-sm md:flex md:justify-between" aria-label="Delivery and payment">
          {[codLine(policy), deliveryLine(policy), `${policy.returnDays}-day returns`, "Help on WhatsApp"].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <SectionSlot page="home" slot="end" />
    </>
  );
}

function RowHeader({ title, link }: { title: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-7 flex items-baseline justify-between gap-4 md:mb-10">
      <h2 className="title-serif">{title}</h2>
      {link && (
        <Link href={link.href} className="shrink-0 text-sm underline underline-offset-4 hover:text-accent">
          {link.label}
        </Link>
      )}
    </div>
  );
}

/** A mood photo with the row's title on it, and the products beside it. The photo is decoration, not a product. */
function PhotoRow({
  photo,
  title,
  line,
  link,
  products,
  flip,
}: {
  photo: string;
  title: string;
  line: string;
  link: { href: string; label: string };
  products: ProductCardData[];
  flip?: boolean;
}) {
  return (
    <section className={`grid gap-7 lg:items-stretch lg:gap-10 ${flip ? "lg:grid-cols-[2fr_1fr]" : "lg:grid-cols-[1fr_2fr]"}`}>
      <div className={`relative -mx-4 min-h-[300px] overflow-hidden bg-secondary text-[#fbf7f1] md:mx-0 ${flip ? "lg:order-2" : ""}`}>
        <Image src={photo} alt="" fill sizes="(max-width:1024px) 100vw, 33vw" className="object-cover" />
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#241711]/85 via-[#241711]/35 to-[#241711]/10" />
        <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
          <h2 className="font-serif text-[2.25rem] font-medium leading-none text-balance md:text-[2.75rem]">{title}</h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#fbf7f1]/90">{line}</p>
          <Link href={link.href} className="mt-4 inline-block text-sm underline decoration-1 underline-offset-[6px] hover:no-underline">
            {link.label}
          </Link>
        </div>
      </div>
      <div className="min-w-0">
        <ProductCarousel products={products} wide />
      </div>
    </section>
  );
}

function ProductRow({
  title,
  link,
  products,
}: {
  title: string;
  link: { href: string; label: string };
  products: ProductCardData[];
}) {
  return (
    <section className="container py-14 md:py-24">
      <RowHeader title={title} link={link} />
      <ProductCarousel products={products} />
    </section>
  );
}
