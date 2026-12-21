import Link from "next/link";
import Image from "next/image";
import { formatPrice, shortName } from "@/lib/utils";

export type DarkPick = { name: string; slug: string; price: number; image: string };

/** Rings photographed on black. The section is the photos' own black, so they have no visible edge. */
export function DarkPicks({ picks }: { picks: DarkPick[] }) {
  if (picks.length < 3) return null;
  return (
    <section className="overflow-hidden bg-[#0b0a0a] py-14 text-[#fbf7f1] md:py-24">
      <div className="container text-center">
        <h2 className="title-serif">Statement rings</h2>
        <Link href="/category/rings" className="mt-2 inline-flex min-h-[44px] items-center text-sm underline decoration-1 underline-offset-[6px] hover:no-underline">
          Shop rings
        </Link>
      </div>
      <ul className="no-scrollbar mt-4 flex snap-x snap-mandatory overflow-x-auto md:container md:mt-6 md:grid md:grid-cols-3 md:gap-6">
        {picks.slice(0, 3).map((p) => (
          <li key={p.slug} className="w-[78vw] shrink-0 snap-center md:w-auto">
            <Link href={`/products/${p.slug}`} className="group block text-center">
              <span className="relative block aspect-square overflow-hidden">
                <Image
                  src={p.image}
                  alt=""
                  fill
                  sizes="(max-width:768px) 78vw, 33vw"
                  className="object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
                />
              </span>
              <span className="mx-auto mt-4 block max-w-[17rem] text-sm leading-snug underline-offset-4 group-hover:underline">{shortName(p.name)}</span>
              <span className="mt-1 block text-sm tabular-nums text-[#c9bfb4]">{formatPrice(p.price)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
