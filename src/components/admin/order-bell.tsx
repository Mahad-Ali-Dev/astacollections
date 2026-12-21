"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime, formatPrice } from "@/lib/utils";

type RecentOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  shippingCity: string;
  total: number;
  createdAt: string;
};

const POLL_MS = 30_000;
/** Newest order this browser has already been shown in the bell. */
const SEEN_KEY = "asta-admin-orders-seen";

const readSeen = () => {
  try {
    return localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
};
const writeSeen = (at: string) => {
  try {
    localStorage.setItem(SEEN_KEY, at);
  } catch {}
};

/** Two soft notes. Browsers stay silent until the page has been clicked once. */
function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.18;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch {}
}

export function OrderBell() {
  const router = useRouter();
  const pathname = usePathname();
  const [orders, setOrders] = useState<RecentOrder[]>([]);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  const latest = useRef<string | null>(null); // newest order already announced in this tab
  const path = useRef(pathname);
  path.current = pathname;
  const box = useRef<HTMLDivElement>(null);

  const check = useCallback(async () => {
    let list: RecentOrder[];
    try {
      const res = await fetch("/api/admin/order-alerts/recent", { cache: "no-store" });
      if (!res.ok) return;
      list = (await res.json()).orders;
    } catch {
      return; // offline: try again next time
    }
    setOrders(list);

    const newest = list[0]?.createdAt ?? new Date(0).toISOString();
    if (latest.current === null) {
      // First look. A browser that has never opened the bell starts from now
      // instead of calling every old order new.
      latest.current = newest;
      const seen = readSeen() ?? newest;
      writeSeen(seen);
      setSeenAt(seen);
      return;
    }

    const fresh = list.filter((o) => o.createdAt > latest.current!);
    if (fresh.length === 0) return;
    latest.current = newest;

    const first = fresh[0];
    const title = fresh.length === 1 ? `New order ${first.orderNumber}` : `${fresh.length} new orders`;
    const body = `${first.customerName}, ${first.shippingCity} · ${formatPrice(first.total)}`;
    const href = fresh.length === 1 ? `/admin/orders/${first.id}` : "/admin/orders";
    chime();
    toast.success(title, {
      description: body,
      duration: 15_000,
      action: { label: "View", onClick: () => router.push(href) },
    });
    if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
      try {
        const n = new Notification(title, { body, tag: first.id });
        n.onclick = () => {
          window.focus();
          router.push(href);
          n.close();
        };
      } catch {} // some phones only allow these from an installed app
    }
    // Refresh the lists only; never a page where something may be half-typed.
    if (path.current === "/admin" || path.current === "/admin/orders") router.refresh();
  }, [router]);

  useEffect(() => {
    if ("Notification" in window) setPermission(Notification.permission);
    check();
    const timer = setInterval(check, POLL_MS);
    const onVisible = () => !document.hidden && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  const markSeen = useCallback(() => {
    if (!orders[0]) return;
    writeSeen(orders[0].createdAt);
    setSeenAt(orders[0].createdAt);
  }, [orders]);

  /** New orders stay highlighted while the list is open; closing it clears them. */
  const close = useCallback(() => {
    markSeen();
    setOpen(false);
  }, [markSeen]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const unread = seenAt ? orders.filter((o) => o.createdAt > seenAt).length : 0;
  const count = unread >= 20 ? "20+" : String(unread);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => {
          if (open) return close();
          toast.dismiss(); // the pop-up sits right on top of this list
          setOpen(true);
        }}
        aria-expanded={open}
        aria-label={unread > 0 ? `Orders: ${count} new` : "Orders: nothing new"}
        className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white">
            {count}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-14 z-40 overflow-hidden rounded-lg border bg-card shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="text-sm font-medium">Latest orders</p>
            {unread > 0 && (
              <button type="button" onClick={markSeen} className="text-xs text-accent hover:underline">
                Mark all as seen
              </button>
            )}
          </div>
          <ul className="max-h-80 divide-y overflow-y-auto">
            {orders.length === 0 && (
              <li className="p-6 text-center text-sm text-muted-foreground">No orders yet.</li>
            )}
            {orders.slice(0, 10).map((o) => (
              <li key={o.id}>
                <Link
                  href={`/admin/orders/${o.id}`}
                  onClick={close}
                  className={`block px-4 py-3 text-sm hover:bg-muted ${seenAt && o.createdAt > seenAt ? "bg-accent/10" : ""}`}
                >
                  <span className="flex justify-between gap-3">
                    <span className="truncate font-medium">{o.customerName}</span>
                    <span className="shrink-0 tabular-nums">{formatPrice(o.total)}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {o.shippingCity} · {formatDateTime(o.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {permission === "default" && (
            <button
              type="button"
              onClick={async () => setPermission(await Notification.requestPermission())}
              className="w-full border-t px-4 py-3 text-left text-xs text-accent hover:bg-muted"
            >
              Also show pop-ups while I&apos;m in another tab
            </button>
          )}
          <Link
            href="/admin/orders"
            onClick={close}
            className="block border-t px-4 py-3 text-center text-sm font-medium hover:bg-muted"
          >
            See all orders
          </Link>
        </div>
      )}
    </div>
  );
}
