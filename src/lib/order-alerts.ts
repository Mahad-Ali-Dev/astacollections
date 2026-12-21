import { prisma } from "./prisma";
import { formatPrice } from "./utils";
import { getSettings } from "./settings";
import { sendAdminOrderAlert, type OrderEmailData } from "./email";

// ───────────────────────────────────────────────────────────
//  New-order alerts to the admin, by email and WhatsApp
//
//  Email goes through Resend, like the customer's confirmation, and is on
//  unless switched off in Admin → Settings.
//
//  WhatsApp is sent through Meta's official WhatsApp Cloud API. Needs, in the hosting
//  environment (never in the database or the browser):
//    WHATSAPP_TOKEN             permanent system-user access token
//    WHATSAPP_PHONE_NUMBER_ID   the number the alerts are sent FROM
//  and an approved "utility" template (TEMPLATE_BODY below).
//  Who RECEIVES the alert is set in Admin → Settings.
//
//  A failed alert never affects the order: it is recorded and shown in
//  Admin → Settings instead.
// ───────────────────────────────────────────────────────────

/** Keys starting with "_" are internal: never part of getSettings(), so the
 *  admin's private number can't end up in a storefront page. */
const CONFIG_KEY = "_orderAlerts";
const LAST_KEY = { email: "_orderAlertsLastEmail", whatsapp: "_orderAlertsLast" };

const API_BASE = process.env.WHATSAPP_API_BASE ?? "https://graph.facebook.com/v23.0";
export const TEMPLATE_NAME = process.env.WHATSAPP_TEMPLATE ?? "new_order_alert";
export const TEMPLATE_LANG = process.env.WHATSAPP_TEMPLATE_LANG ?? "en";

/** The exact text to submit to Meta. {{1}}..{{6}} are filled by orderParams(). */
export const TEMPLATE_BODY = `New order {{1}} on your store.
Customer: {{2}}
City: {{3}}
Items: {{4}}
Total: {{5}}
Payment: {{6}}
Open your admin panel to confirm it.`;

export type OrderAlertConfig = {
  /** WhatsApp on/off */
  enabled: boolean;
  whatsapp: string;
  emailEnabled: boolean;
  email: string;
};
export type OrderAlertResult = { ok: boolean; at: string; error?: string };

async function readJson<T>(key: string): Promise<T | null> {
  const row = await prisma.setting.findUnique({ where: { key } });
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

const writeJson = (key: string, value: unknown) =>
  prisma.setting.upsert({
    where: { key },
    create: { key, value: JSON.stringify(value) },
    update: { value: JSON.stringify(value) },
  });

/** 0326-4348024, +92 326 4348024, 0092326... → 923264348024. Null if not a phone number. */
export function normalizeWhatsapp(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = `92${d.slice(1)}`;
  else if (d.length === 10 && d.startsWith("3")) d = `92${d}`;
  return d.length >= 11 && d.length <= 15 ? d : null;
}

export async function getOrderAlertConfig(): Promise<OrderAlertConfig> {
  const [saved, settings] = await Promise.all([
    readJson<Partial<OrderAlertConfig>>(CONFIG_KEY),
    getSettings(),
  ]);
  // Until an address is saved here, alerts go to the store's own email.
  return { enabled: false, whatsapp: "", emailEnabled: true, ...saved, email: saved?.email || settings.storeEmail };
}

export const saveOrderAlertConfig = (config: OrderAlertConfig) => writeJson(CONFIG_KEY, config);
export async function getLastOrderAlerts() {
  const [email, whatsapp] = await Promise.all([
    readJson<OrderAlertResult>(LAST_KEY.email),
    readJson<OrderAlertResult>(LAST_KEY.whatsapp),
  ]);
  return { email, whatsapp };
}
export const isWhatsappConnected = () =>
  Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

export type AlertOrder = OrderEmailData & { orderId?: string; notes?: string | null };

// Meta rejects parameters containing line breaks, tabs or long runs of spaces.
const clean = (s: string, max: number) => {
  const t = s.replace(/\s+/g, " ").trim() || "-";
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

const orderParams = (o: AlertOrder) => [
  clean(o.orderNumber, 60),
  clean(`${o.customerName}, ${o.customerPhone}`, 120),
  clean(o.shippingCity, 60),
  clean(o.items.map((i) => `${i.quantity} x ${i.name}`).join(", "), 400),
  clean(formatPrice(o.total), 40),
  o.paymentMethod === "COD" ? "Cash on delivery" : "Bank transfer",
];

/** Send one alert and record how it went. Never throws. */
export async function sendOrderWhatsapp(order: AlertOrder, to: string): Promise<OrderAlertResult> {
  const at = new Date().toISOString();
  let result: OrderAlertResult;
  if (!isWhatsappConnected()) {
    result = { ok: false, at, error: "WhatsApp isn't connected yet." };
  } else {
    try {
      const res = await fetch(`${API_BASE}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: TEMPLATE_NAME,
            language: { code: TEMPLATE_LANG },
            components: [
              { type: "body", parameters: orderParams(order).map((text) => ({ type: "text", text })) },
            ],
          },
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const data = await res.json().catch(() => null);
      result = res.ok
        ? { ok: true, at }
        : { ok: false, at, error: data?.error?.message ?? `WhatsApp replied with error ${res.status}` };
    } catch {
      result = { ok: false, at, error: "Couldn't reach WhatsApp." };
    }
  }
  if (!result.ok) console.error("[order-alerts] not sent:", result.error);
  await writeJson(LAST_KEY.whatsapp, result).catch((e) => console.error("[order-alerts] log failed:", e));
  return result;
}

/** Email one alert and record how it went. Never throws. */
export async function sendOrderEmail(order: AlertOrder, to: string): Promise<OrderAlertResult> {
  const { ok, reason } = await sendAdminOrderAlert(order, to);
  const result: OrderAlertResult = { ok, at: new Date().toISOString(), ...(ok ? {} : { error: reason }) };
  await writeJson(LAST_KEY.email, result).catch((e) => console.error("[order-alerts] log failed:", e));
  return result;
}

/** Called after an order is saved: sends whichever alerts are switched on. */
export async function alertAdminOfOrder(order: AlertOrder) {
  try {
    const { enabled, whatsapp, emailEnabled, email } = await getOrderAlertConfig();
    await Promise.all([
      emailEnabled && email ? sendOrderEmail(order, email) : null,
      enabled && whatsapp ? sendOrderWhatsapp(order, whatsapp) : null,
    ]);
  } catch (e) {
    console.error("[order-alerts] failed:", e);
  }
}
