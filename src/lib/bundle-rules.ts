import { prisma } from "./prisma";
import type { BundleRule } from "./bundles";

/** Live bundles that contain any of these products (server only). */
export async function getBundleRules(productIds: string[]): Promise<BundleRule[]> {
  return prisma.bundle.findMany({
    where: { isActive: true, items: { some: { productId: { in: productIds } } } },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      discountType: true,
      discountValue: true,
      items: { select: { productId: true, quantity: true } },
    },
  });
}
