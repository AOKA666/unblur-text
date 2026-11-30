import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { forgetProOrder, resolveProOrder, waffoConfigured } from "@/lib/waffo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* The browser asks; the server answers from Waffo. Nothing here trusts a
   client-sent token, so a patched localStorage cannot fake a Pro pass. */

export async function GET(request: Request) {
  const user = readSession(request);

  if (!user) {
    return NextResponse.json({ plan: "free", signedIn: false });
  }

  if (!waffoConfigured()) {
    return NextResponse.json({ plan: "free", signedIn: true, error: "not_configured" });
  }

  forgetProOrder(user.sub);
  const { orderId, stale } = await resolveProOrder(user.sub, user.email);

  return NextResponse.json({
    plan: orderId ? "pro" : "free",
    signedIn: true,
    email: user.email,
    orderId,
    stale,
  });
}

export async function POST(request: Request) {
  return GET(request);
}
