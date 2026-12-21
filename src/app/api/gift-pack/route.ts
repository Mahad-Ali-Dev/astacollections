import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { GIFT_PACK_SKU } from "@/lib/gift-pack";

export const dynamic = "force-dynamic";

// The live gift pack product, or null when it doesn't exist, is switched off,
// or is sold out — in which case the storefront hides the gift option.
export async function GET() {
  const p = await prisma.product.findFirst({
    where: {
      sku: { equals: GIFT_PACK_SKU, mode: "insensitive" },
      isActive: true,
      stock: { gt: 0 },
    },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  return NextResponse.json({
    giftPack: p && {
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      price: p.price,
      stock: p.stock,
      image: p.images[0]?.url,
      shortDesc: p.shortDesc,
    },
  });
}
