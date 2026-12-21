import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminFromRequest } from "@/lib/auth";
import {
  TEMPLATE_BODY,
  TEMPLATE_LANG,
  TEMPLATE_NAME,
  getLastOrderAlerts,
  getOrderAlertConfig,
  isWhatsappConnected,
  normalizeWhatsapp,
  saveOrderAlertConfig,
  sendOrderEmail,
  sendOrderWhatsapp,
} from "@/lib/order-alerts";

export const dynamic = "force-dynamic";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export async function GET(req: NextRequest) {
  if (!(await getAdminFromRequest(req))) return unauthorized();
  const [config, last] = await Promise.all([getOrderAlertConfig(), getLastOrderAlerts()]);
  return NextResponse.json({
    config,
    last,
    connected: isWhatsappConnected(),
    template: { name: TEMPLATE_NAME, language: TEMPLATE_LANG, body: TEMPLATE_BODY },
  });
}

const schema = z.object({
  enabled: z.boolean(),
  whatsapp: z.string().max(30),
  emailEnabled: z.boolean(),
  email: z.string().trim().max(200),
});

export async function PUT(req: NextRequest) {
  if (!(await getAdminFromRequest(req))) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { enabled, emailEnabled, email } = parsed.data;
  if ((emailEnabled || email) && !z.string().email().safeParse(email).success) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }
  const typed = parsed.data.whatsapp.trim();
  const whatsapp = typed ? normalizeWhatsapp(typed) : "";
  if (whatsapp === null || (enabled && !whatsapp)) {
    return NextResponse.json({ error: "Enter a valid WhatsApp number, like 0300 1234567" }, { status: 400 });
  }
  const config = { enabled, whatsapp, emailEnabled, email };
  await saveOrderAlertConfig(config);
  return NextResponse.json({ config });
}

/** Send a sample alert to the saved address or number. */
export async function POST(req: NextRequest) {
  if (!(await getAdminFromRequest(req))) return unauthorized();
  const channel: unknown = (await req.json().catch(() => null))?.channel;
  if (channel !== "email" && channel !== "whatsapp") {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const config = await getOrderAlertConfig();
  const to = config[channel];
  if (!to) return NextResponse.json({ error: "Save where to send alerts first" }, { status: 400 });

  const sample = {
    orderNumber: "TEST",
    customerName: "Test message",
    customerEmail: "",
    customerPhone: "no real order",
    shippingAddress: "This is only a test",
    shippingCity: "Lahore",
    paymentMethod: "COD",
    subtotal: 1000,
    discountAmount: 0,
    shippingFee: 0,
    total: 1000,
    advancePaid: 0,
    createdAt: new Date(),
    items: [{ name: "Sample item", sku: "TEST", price: 1000, quantity: 1 }],
  };
  const last = await (channel === "email" ? sendOrderEmail(sample, to) : sendOrderWhatsapp(sample, to));
  return NextResponse.json({ last }, { status: last.ok ? 200 : 502 });
}
