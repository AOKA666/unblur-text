import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { authConfigured, encodeState, safeNext } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!authConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));

  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI || `${url.origin}/api/auth/google/callback`;

  const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorize.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID as string);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", "openid email profile");
  authorize.searchParams.set("state", encodeState({ next, nonce: randomBytes(12).toString("hex") }));
  authorize.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(authorize.toString());
}
