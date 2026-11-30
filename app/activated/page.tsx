"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { writeEntitlement } from "@/lib/entitlement";

type State =
  | { kind: "loading" }
  | { kind: "ok"; email: string | null }
  | { kind: "signed_out" }
  | { kind: "pending" }
  | { kind: "error"; message: string };

const POLL_DELAYS_MS = [1200, 2500, 2500, 3000, 3000, 4000];

type Payload = { plan?: string; signedIn?: boolean; email?: string | null; orderId?: string | null };

async function check(): Promise<Payload | null> {
  try {
    const response = await fetch("/api/entitlement", { method: "POST", cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()) as Payload;
  } catch {
    return null;
  }
}

export default function ActivatedPage() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    let attempt = 0;

    const run = async () => {
      const payload = await check();
      if (cancelled) return;

      if (!payload) {
        setState({ kind: "error", message: "The activation check failed. Reload to retry." });
        return;
      }
      if (payload.plan === "pro") {
        writeEntitlement({
          plan: "pro",
          account: payload.email ?? null,
          orderId: payload.orderId ?? null,
          activatedAt: new Date().toISOString(),
        });
        setState({ kind: "ok", email: payload.email ?? null });
        return;
      }
      if (!payload.signedIn) {
        setState({ kind: "signed_out" });
        return;
      }
      if (attempt >= POLL_DELAYS_MS.length) {
        setState({ kind: "pending" });
        return;
      }
      const delay = POLL_DELAYS_MS[attempt];
      attempt += 1;
      setTimeout(run, delay);
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="shell max-w-[60ch] py-20">
      <div className="rounded-2xl border border-line bg-white p-8 shadow-card">
        {state.kind === "loading" ? (
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-signal" aria-hidden="true" />
            <p className="text-[15px]">Confirming the payment with Waffo…</p>
          </div>
        ) : state.kind === "ok" ? (
          <>
            <CheckCircle2 className="h-7 w-7 text-signal" aria-hidden="true" />
            <h1 className="mt-4 font-serif text-[30px] leading-tight">The Pro pass is active.</h1>
            <p className="mt-3 text-[14px] leading-relaxed text-muted">
              It is tied to{state.email ? ` ${state.email}` : " your Google account"}, not to a
              browser. Sign in with the same Google account on any device and the pass is
              there — no daily limit, 4× upscale and Word export unlocked.
            </p>
            <Link
              href="/#tool"
              className="mt-6 inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[14px] font-medium text-paper"
            >
              Open a screenshot
            </Link>
          </>
        ) : state.kind === "signed_out" ? (
          <>
            <XCircle className="h-7 w-7 text-signal" aria-hidden="true" />
            <h1 className="mt-4 font-serif text-[26px] leading-tight">Sign in to claim the pass.</h1>
            <p className="mt-3 text-[14px] leading-relaxed text-muted">
              The pass belongs to the Google account that paid. Sign in with that same
              account and this page will pick it up.
            </p>
            <Link
              href={`/api/auth/google/start?next=${encodeURIComponent("/activated")}`}
              className="mt-6 inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[14px] font-medium text-paper"
            >
              Continue with Google
            </Link>
          </>
        ) : state.kind === "pending" ? (
          <>
            <Loader2 className="h-7 w-7 text-muted" aria-hidden="true" />
            <h1 className="mt-4 font-serif text-[26px] leading-tight">
              The payment hasn&apos;t settled yet.
            </h1>
            <p className="mt-3 text-[14px] leading-relaxed text-muted">
              Waffo has not marked the order as completed. Card payments usually settle in a
              few seconds; bank transfers can take longer. Reload this page in a minute.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-[13px] font-medium"
              >
                Check again
              </button>
              <Link href="/pricing" className="text-[13px] underline underline-offset-4">
                Back to pricing
              </Link>
            </div>
          </>
        ) : (
          <>
            <XCircle className="h-7 w-7 text-signal" aria-hidden="true" />
            <h1 className="mt-4 font-serif text-[26px] leading-tight">Couldn&apos;t check.</h1>
            <p className="mt-3 text-[14px] leading-relaxed text-muted">{state.message}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              If you were charged, write to hello@unblurtext.site with the email you paid
              from and we will match it manually.
            </p>
            <Link
              href="/pricing"
              className="mt-6 inline-block text-[13.5px] underline underline-offset-4"
            >
              Back to pricing
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
