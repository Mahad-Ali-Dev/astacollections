"use client";

import { useState } from "react";

/**
 * One plain line for an active coupon. The end date shows only when the coupon
 * has a real expiry set in Admin → Coupons.
 */
export function OfferBand({
  code,
  headline,
  terms,
  expiresAt,
}: {
  code: string;
  headline: string;
  terms: string;
  /** ISO date from the coupon record, or null when the coupon has no expiry. */
  expiresAt: string | null;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked: the code is still readable on the button.
    }
  };

  const ends = expiresAt
    ? new Date(expiresAt).toLocaleDateString("en-PK", { day: "numeric", month: "long", timeZone: "Asia/Karachi" })
    : null;

  return (
    <section className="bg-[#efe3da]">
      <div className="container flex flex-col items-center gap-6 py-12 text-center md:py-16">
        <div>
          <h2 className="title-serif">{headline}</h2>
          <p className="mt-3 text-sm text-foreground/75">
            {terms}
            {ends && ` Ends ${ends}.`}
          </p>
        </div>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? `Code ${code} copied` : `Copy code ${code}`}
          className="inline-flex h-12 items-center gap-4 rounded-edge border border-foreground px-5 text-sm hover:bg-foreground hover:text-background"
        >
          <span className="font-semibold">{code}</span>
          <span aria-live="polite">{copied ? "Copied" : "Copy code"}</span>
        </button>
      </div>
    </section>
  );
}
