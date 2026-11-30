import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  authConfigured,
  decodeState,
  encodeSession,
  safeNext,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type GoogleTokenResponse = {
  id_token?: string;
  error?: string;
  error_description?: string;
};

type IdTokenPayload = {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  aud?: string;
  iss?: string;
  exp?: number;
};

function decodeIdToken(token: string): IdTokenPayload | null {
  const segment = token.split(".")[1];
  if (!segment) return null;
  try {
    return JSON.parse(Buffer.from(segment, "base64url").toString("utf8")) as IdTokenPayload;
  } catch {
    return null;
  }
}

function fail(origin: string, why: string) {
  return NextResponse.redirect(new URL(`/pricing?signin=failed&why=${encodeURIComponent(why)}`, origin));
}

export async function GET(request: Request) {
  if (!authConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const url = new URL(request.url);
  const state = decodeState(url.searchParams.get("state"));
  const next = safeNext(state?.next ?? null);

  const code = url.searchParams.get("code");
  if (!code) {
    return fail(url.origin, `no_code:${url.searchParams.get("error") ?? "none"}`);
  }

  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI || `${url.origin}/api/auth/google/callback`;

  let payload: GoogleTokenResponse;
  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID as string,
        client_secret: process.env.GOOGLE_CLIENT_SECRET as string,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    payload = (await response.json()) as GoogleTokenResponse;
  } catch {
    return fail(url.origin, "exchange_network");
  }

  if (!payload.id_token) {
    return fail(url.origin, `exchange:${payload.error ?? "no_id_token"}:${payload.error_description ?? ""}`);
  }

  const claims = decodeIdToken(payload.id_token);
  const clientId = process.env.GOOGLE_CLIENT_ID as string;
  const issuerOk = claims?.iss === "https://accounts.google.com" || claims?.iss === "accounts.google.com";
  const fresh = typeof claims?.exp === "number" && claims.exp > Math.floor(Date.now() / 1000);

  if (!claims?.sub || !claims.email || claims.aud !== clientId || !issuerOk || !fresh) {
    const reasons = [
      claims?.sub ? "" : "sub",
      claims?.email ? "" : "email",
      claims?.aud === clientId ? "" : "aud",
      issuerOk ? "" : "iss",
      fresh ? "" : "exp",
    ]
      .filter(Boolean)
      .join(",");
    return fail(url.origin, `claims:${reasons || "unknown"}`);
  }

  const response = NextResponse.redirect(new URL(next, url.origin));
  response.cookies.set({
    name: SESSION_COOKIE,
    value: encodeSession({
      sub: claims.sub,
      email: claims.email,
      name: claims.name ?? "",
      picture: claims.picture,
    }),
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return response;
}
