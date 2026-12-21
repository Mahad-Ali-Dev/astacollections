"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { OrderAlertConfig, OrderAlertResult } from "@/lib/order-alerts";
import { formatDateTime } from "@/lib/utils";

type Channel = "email" | "whatsapp";

type State = {
  config: OrderAlertConfig;
  last: Record<Channel, OrderAlertResult | null>;
  connected: boolean;
  template: { name: string; language: string; body: string };
};

export function OrderAlertsCard() {
  const [state, setState] = useState<State | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<null | "save" | Channel>(null);

  useEffect(() => {
    fetch("/api/admin/order-alerts")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setState)
      .catch(() => setFailed(true));
  }, []);

  const setConfig = (patch: Partial<OrderAlertConfig>) =>
    setState((s) => s && { ...s, config: { ...s.config, ...patch } });

  const save = async () => {
    const res = await fetch("/api/admin/order-alerts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state!.config),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Couldn't save");
      return false;
    }
    setConfig(data.config);
    return true;
  };

  const run = async (kind: "save" | Channel) => {
    setBusy(kind);
    try {
      if (!(await save())) return;
      if (kind === "save") {
        toast.success("Order alerts saved");
        return;
      }
      const data = await (await fetch("/api/admin/order-alerts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ channel: kind }),
        })).json();
      if (data.last) setState((s) => s && { ...s, last: { ...s.last, [kind]: data.last } });
      if (data.last?.ok) toast.success(kind === "email" ? "Test sent. Check your inbox and spam." : "Test sent. Check your WhatsApp.");
      else toast.error(data.last?.error ?? data.error ?? "Test failed");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="bg-card border rounded-lg p-6 space-y-4">
      <div>
        <h2 className="font-semibold">Order alerts</h2>
        <p className="text-sm text-muted-foreground">
          Hear about it every time a customer places an order.
        </p>
      </div>

      {failed ? (
        <p className="text-sm text-destructive">Couldn&apos;t load this section. Refresh the page to try again.</p>
      ) : !state ? (
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      ) : (
        <>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={state.config.emailEnabled}
              onChange={(e) => setConfig({ emailEnabled: e.target.checked })}
            />
            Email me every new order (free)
          </label>
          <div className="max-w-sm">
            <Label htmlFor="alert-email">Send emails to</Label>
            <Input
              id="alert-email"
              type="email"
              value={state.config.email}
              onChange={(e) => setConfig({ email: e.target.value })}
            />
          </div>
          <LastAlert result={state.last.email} accepted="sent" />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => run("email")}
            disabled={busy !== null || !state.config.email}
          >
            {busy === "email" ? "Sending..." : "Send test email"}
          </Button>

          <hr />

          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={state.config.enabled}
              onChange={(e) => setConfig({ enabled: e.target.checked })}
            />
            WhatsApp me every new order
          </label>
          <div className="max-w-sm">
            <Label htmlFor="alert-whatsapp">Your WhatsApp number</Label>
            <Input
              id="alert-whatsapp"
              type="tel"
              placeholder="0300 1234567"
              value={state.config.whatsapp}
              onChange={(e) => setConfig({ whatsapp: e.target.value })}
            />
            <p className="mt-1 text-xs text-muted-foreground">Private: customers never see this number.</p>
          </div>

          {!state.connected && (
            <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-medium">WhatsApp isn&apos;t connected yet, so no messages will be sent.</p>
              <p>
                In Meta&apos;s WhatsApp Manager, create a <strong>Utility</strong> template named{" "}
                <code>{state.template.name}</code> (language code <code>{state.template.language}</code>) with this text:
              </p>
              <pre className="whitespace-pre-wrap rounded bg-white/70 p-3 text-xs">{state.template.body}</pre>
              <p>
                Then add <code>WHATSAPP_TOKEN</code> and <code>WHATSAPP_PHONE_NUMBER_ID</code> to the site&apos;s
                environment variables in Vercel and redeploy.
              </p>
            </div>
          )}

          <LastAlert result={state.last.whatsapp} accepted="accepted by WhatsApp" />

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => run("save")} disabled={busy !== null}>
              {busy === "save" ? "Saving..." : "Save alerts"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => run("whatsapp")}
              disabled={busy !== null || !state.connected || !state.config.whatsapp}
            >
              {busy === "whatsapp" ? "Sending..." : "Send test WhatsApp"}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function LastAlert({ result, accepted }: { result: OrderAlertResult | null; accepted: string }) {
  if (!result) return null;
  return (
    <p className={`text-xs ${result.ok ? "text-green-700" : "text-destructive"}`}>
      Last alert {formatDateTime(result.at)}: {result.ok ? accepted : `not sent. ${result.error}`}
    </p>
  );
}
