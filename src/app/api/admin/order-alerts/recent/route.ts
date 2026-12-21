import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Newest orders for the bell in the admin header. */
export async function GET(req: NextRequest) {
  if (!(await getAdminFromRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, orderNumber: true, customerName: true, shippingCity: true, total: true, createdAt: true },
  });
  return NextResponse.json({ orders });
}
