import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getStorePolicy } from "@/lib/store-policy";
import { getSettings } from "@/lib/settings";
import { SectionSlot } from "@/components/shop/section-slot";
import { pageMeta } from "@/lib/seo";

// Built once and reused; admin saves and orders expire it at once
// (src/lib/storefront.ts). This is only the daily backstop.
export const revalidate = 86400;

export const metadata = pageMeta({
  title: "About Asta Collections: Stainless Steel Jewellery from Lahore",
  description:
    "Asta Collections is an online jewellery store in Lahore selling stainless steel rings, pendant sets, studs and bracelets across Pakistan with cash on delivery.",
  path: "/about",
});

export default async function AboutPage() {
  const [settings, policy] = await Promise.all([getSettings(), getStorePolicy()]);
  return (
    <>
      <section className="container grid items-center gap-8 py-10 md:grid-cols-2 md:gap-16 md:py-20">
        <div className="relative aspect-[4/5] overflow-hidden bg-secondary">
          <Image
            src={settings.aboutHeroImage}
            alt=""
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
        <div className="max-w-lg">
          <h1 className="display-1">About Asta Collections</h1>
          <div className="mt-5 space-y-4 leading-relaxed text-muted-foreground">
            <p>
              We are a jewellery shop in Lahore. We sell stainless steel rings, pendant sets,
              earrings, bracelets and handcuffs in gold and silver tones.
            </p>
            <p>
              We deliver across Pakistan{policy.codEnabled ? ", and you can pay cash on delivery" : ""}. If something
              isn&apos;t right, you have {policy.returnDays} days to send it back.
            </p>
            <p>Not sure about a size or a piece? Message us on WhatsApp and we&apos;ll help you choose.</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/products">
              <Button size="lg">Shop all jewellery</Button>
            </Link>
            <Link href="/contact">
              <Button size="lg" variant="outline">Contact us</Button>
            </Link>
          </div>
        </div>
      </section>

      <SectionSlot page="about" slot="story" />
      <SectionSlot page="about" slot="values" />
      <SectionSlot page="about" slot="end" />
    </>
  );
}
