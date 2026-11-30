"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { plans } from "@/lib/pricing";
import { readEntitlement, refreshEntitlement } from "@/lib/entitlement";
import { cn } from "@/lib/utils";

type BuyState = "idle" | "loading" | "auth" | "unavailable" | "error";

export function PricingCards() {
  const [buyState, setBuyState] = useState<BuyState>("idle");
  const [pro, setPro] = useState(false);

  useEffect(() => {
    const sync = () => setPro(readEntitlement().plan === "pro");
    sync();
    void refreshEntitlement();
    window.addEventListener("ut:entitlement-changed", sync);
    return () => window.removeEventListener("ut:entitlement-changed", sync);
  }, []);

  const buyPro = async () => {
    setBuyState("loading");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "pro" }),
      });
      if (response.status === 401) {
        setBuyState("auth");
        return;
      }
      if (response.status === 503) {
        setBuyState("unavailable");
        return;
      }
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error || "Checkout failed");
      window.location.href = payload.url;
    } catch {
      setBuyState("error");
    }
  };

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {plans.map((plan) => {
        const isPro = plan.id === "pro";
        return (
          <div
            key={plan.id}
            className={cn(
              "flex flex-col rounded-2xl border p-6 md:p-7",
              plan.highlight
                ? "border-ink/15 bg-white shadow-card"
                : "border-line bg-white/60",
            )}
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-[15px] font-medium">{plan.name}</h3>
              {plan.highlight ? (
                <span className="rounded-full bg-signal px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  Recommended
                </span>
              ) : null}
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-serif text-[34px] leading-none">{plan.price}</span>
              <span className="text-[12px] text-muted">{plan.cadence}</span>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">{plan.summary}</p>

            <ul className="mt-5 space-y-2.5">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2 text-[13px] leading-relaxed">
                  <Check
                    className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", isPro ? "text-signal" : "text-muted")}
                    aria-hidden="true"
                  />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 pt-1">
              {isPro ? (
                pro ? (
                  <p className="rounded-lg border border-line bg-paper px-3 py-2.5 text-[12.5px] text-muted">
                    Pro is active on this account. No further payment needed.
                  </p>
                ) : (
                  <>
                    <Button
                      variant="signal"
                      className="w-full"
                      onClick={() => void buyPro()}
                      disabled={buyState === "loading"}
                    >
                      {buyState === "loading" ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : null}
                      Buy the Pro pass
                    </Button>
                    {buyState === "auth" ? (
                      <div className="mt-2 rounded-lg border border-dashed border-line px-3 py-2.5">
                        <p className="text-[11.5px] leading-relaxed text-muted">
                          One step first: the pass is tied to the Google account you pay
                          with, so you can use it on another device.
                        </p>
                        <Link
                          href={`/api/auth/google/start?next=${encodeURIComponent("/pricing")}`}
                          className="mt-2 inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-[12.5px] font-medium text-paper"
                        >
                          Continue with Google
                        </Link>
                      </div>
                    ) : null}
                    {buyState === "unavailable" ? (
                      <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                        Payments are not connected in this deployment yet. Nothing will
                        be charged — the free tier still works.
                      </p>
                    ) : null}
                    {buyState === "error" ? (
                      <p className="mt-2 text-[11.5px] leading-relaxed text-signal">
                        Checkout could not start. Try again, or write to
                        hello@unblurtext.site if you were already charged.
                      </p>
                    ) : null}
                    {buyState === "idle" ? (
                      <p className="mt-2 text-[11px] leading-relaxed text-muted">
                        Sign-in with Google is required. The pass follows that account, not
                        this browser.
                      </p>
                    ) : null}
                  </>
                )
              ) : (
                <Link
                  href="/#tool"
                  className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-line bg-white text-[14px] font-medium transition-colors hover:border-ink/40"
                >
                  {plan.cta}
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
