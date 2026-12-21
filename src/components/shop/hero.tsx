import Link from "next/link";
import Image from "next/image";

export type HeroSlide = {
  title: string;
  titleAccent: string;
  description: string;
  cta: { label: string; href: string };
  image: string;
};

// Average width of a capital in the serif, in em. Used to size the headline so
// it spans the photo whatever the admin types.
const CAP = 0.74;
const fit = (chars: number, max: number, min: number) => Math.max(min, Math.min(max, 92 / (chars * CAP))).toFixed(2) + "vw";

/**
 * Two worn photos edge to edge with one headline across both (one photo on
 * phones). Words, link and left photo come from slide 1 in Admin -> Site
 * content, the right photo and its link from slide 2. The header lies over the
 * photos, so the top is shaded.
 */
export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [main, second] = slides;
  if (!main) return null;
  const title = main.title.trim();
  const accent = main.titleAccent.trim();
  const whole = `${title} ${accent}`.trim();
  const href = (s: HeroSlide) => s.cta.href?.trim() || "/products";
  const photos = second ? [main, second] : [main];

  return (
    <section aria-label="Featured" className="relative h-[84svh] max-h-[760px] min-h-[520px] overflow-hidden bg-footer text-[#fbf7f1] md:h-[92svh] md:max-h-[860px]">
      <div className={`grid h-full ${second ? "md:grid-cols-2" : ""}`}>
        {photos.map((s, i) => (
          <Link key={i} href={href(s)} tabIndex={-1} aria-hidden="true" className={`relative block overflow-hidden ${i ? "hidden md:block" : ""}`}>
            <Image src={s.image} alt="" fill priority={i === 0} sizes="(max-width:768px) 180vw, 70vw" className="object-cover" />
          </Link>
        ))}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#241711]/60 via-transparent via-40% to-[#241711]/75" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-[4vw] pb-[4.5rem] text-center md:pb-7">
        {main.description && <p className="mx-auto hidden max-w-md text-sm leading-relaxed md:block">{main.description}</p>}
        <Link
          href={href(main)}
          className="pointer-events-auto inline-flex min-h-[44px] items-center text-sm underline decoration-1 underline-offset-[6px] hover:no-underline"
        >
          {main.cta.label.trim() || "Shop now"}
        </Link>
        <h2
          style={{ "--hero-s": fit(Math.max(title.length, accent.length), 16, 9), "--hero-l": fit(whole.length, 11, 5) } as React.CSSProperties}
          className="mt-1 font-serif font-medium uppercase leading-[0.9] tracking-[-0.01em] [font-size:var(--hero-s)] md:whitespace-nowrap md:[font-size:var(--hero-l)]"
        >
          <span className="block md:inline">{title}</span> <span className="block md:inline">{accent}</span>
        </h2>
      </div>
    </section>
  );
}
