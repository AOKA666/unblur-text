import { NextResponse } from "next/server";
import { authConfigured, readSession } from "@/lib/auth";
import { createProCheckout, waffoConfigured } from "@/lib/waffo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Checkout requires a signed-in Google account: the Pro pass is bound to that
   account, so there is always an identity to attach the order to. */

export async function POST(request: Request) {
  if (!waffoConfigured() || !authConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const user = readSession(request);

  if (!user) {
    return NextResponse.json({ error: "auth_required" }, { status: 401 });
  }

  try {
    const url = await createProCheckout({ sub: user.sub, email: user.email });
    return NextResponse.json({ url });
  } catch {
    return NextResponse.json({ error: "checkout_failed" }, { status: 502 });
  }
}
