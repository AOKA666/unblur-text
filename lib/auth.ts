import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "ut:sess";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export type SessionUser = {
  sub: string;
  email: string;
  name: string;
  picture?: string;
};

function secret(): string {
  return process.env.AUTH_SECRET ?? "";
}

export function authConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.AUTH_SECRET,
  );
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function encodeSession(user: SessionUser): string {
  const expires = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = Buffer.from(JSON.stringify({ ...user, exp: expires })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(value: string | undefined | null): SessionUser | null {
  if (!value) return null;
  const [payload, mac] = value.split(".");
  if (!payload || !mac) return null;

  const expected = sign(payload);
  if (mac.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionUser & {
      exp?: number;
    };
    if (!parsed.sub || !parsed.email || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      sub: parsed.sub,
      email: parsed.email,
      name: parsed.name ?? "",
      picture: parsed.picture,
    };
  } catch {
    return null;
  }
}

export function readSession(request: Request): SessionUser | null {
  const cookie = request.headers.get("cookie") ?? "";
  const match = new RegExp(`${SESSION_COOKIE}=([^;]+)`).exec(cookie);
  return decodeSession(match?.[1]);
}

export type OAuthState = { next: string; nonce: string };

export function encodeState(state: OAuthState): string {
  const payload = Buffer.from(JSON.stringify(state)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeState(value: string | null): OAuthState | null {
  if (!value) return null;
  const [payload, mac] = value.split(".");
  if (!payload || !mac) return null;
  const expected = sign(payload);
  if (mac.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as OAuthState;
    if (typeof parsed.next !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/pricing";
  return value;
}
