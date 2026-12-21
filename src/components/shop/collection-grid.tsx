"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

type Collection = { name: string; slug: string; image: string; productCount: number };

/**
 * Collections as a list of large names. On desktop the photo beside the list
 * changes with the name under the pointer (or keyboard focus); on phones each
 * row carries its own small photo.
 */
export function CollectionGrid({ tiles, more }: { tiles: Collection[]; more: Collection[] }) {
  const [active, setActive] = useState(0);
  return (
    <>
      <div className="lg:grid lg:grid-cols-[5fr_7fr] lg:items-stretch lg:gap-16">
        <div className="relative hidden overflow-hidden bg-secondary lg:block">
          {tiles.map((c, i) => (
            <Image
              key={c.slug}
              src={c.image}
              alt=""
              fill
              sizes="(max-width:1024px) 1px, 40vw"
              className={cn("object-cover transition-opacity duration-500", i === active ? "opacity-100" : "opacity-0")}
            />
          ))}
        </div>
        <ul className="border-t border-border">
          {tiles.map((c, i) => (
            <li key={c.slug} className="border-b border-border">
              <Link
                href={`/category/${c.slug}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={cn("flex items-center justify-between gap-4 py-2.5 lg:py-4", i !== active && "lg:text-foreground/50")}
              >
                <span className="font-serif text-[2rem] font-medium leading-tight lg:text-[clamp(2.5rem,4vw,3.75rem)] lg:leading-[1.1]">{c.name}</span>
                <span className="relative h-16 w-16 shrink-0 overflow-hidden bg-secondary lg:hidden">
                  <Image src={c.image} alt="" fill sizes="64px" className="object-cover" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {more.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-x-6 lg:justify-end" aria-label="More collections">
          {more.map((c) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}`} className="inline-flex min-h-[40px] items-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
