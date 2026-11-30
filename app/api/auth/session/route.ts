import { NextResponse } from "next/server";
import { SESSION_COOKIE, authConfigured, readSession } from "@/lib/auth";
import { forgetProOrder, resolveProOrder, waffoConfigured } from "@/lib/waffo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = readSession(request);
  const authEnabled = authConfigured();

  if (!user) {
    return NextResponse.json({ signedIn: false, plan: "free", authEnabled });
  }

  if (!waffoConfigured()) {
    return NextResponse.json({
      signedIn: true,
      authEnabled,
      user: { email: user.email, name: user.name, picture: user.picture ?? null },
      plan: "free",
      error: "payments_not_configured",
    });
  }

  const { orderId, stale } = await resolveProOrder(user.sub, user.email);

  return NextResponse.json({
    signedIn: true,
    authEnabled,
    user: { email: user.email, name: user.name, picture: user.picture ?? null },
    plan: orderId ? "pro" : "free",
    orderId,
    stale,
  });
}

export async function DELETE(request: Request) {
  const user = readSession(request);
  if (user) forgetProOrder(user.sub);

  const response = NextResponse.json({ signedIn: false, plan: "free" });
  response.cookies.set({ name: SESSION_COOKIE, value: "", maxAge: 0, path: "/" });
  return response;
}
