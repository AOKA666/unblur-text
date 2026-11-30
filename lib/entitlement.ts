const STORAGE_KEY = "ut:entitlement";

export type Entitlement = {
  plan: "free" | "pro";
  token?: string;
  activatedAt?: string;
  account?: string | null;
  orderId?: string | null;
};

export type SessionInfo = {
  signedIn: boolean;
  plan: "free" | "pro";
  authEnabled?: boolean;
  user?: { email: string; name: string; picture: string | null } | null;
  orderId?: string | null;
  error?: string;
};

export function readEntitlement(): Entitlement {
  if (typeof window === "undefined") return { plan: "free" };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { plan: "free" };
    const parsed = JSON.parse(raw) as Entitlement;
    if (parsed.plan === "pro") return parsed;
    return { plan: "free", account: parsed.account ?? null };
  } catch {
    return { plan: "free" };
  }
}

export function writeEntitlement(entitlement: Entitlement) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entitlement));
  window.dispatchEvent(new Event("ut:entitlement-changed"));
}

export function clearEntitlement() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event("ut:entitlement-changed"));
}

export function isPro(): boolean {
  return readEntitlement().plan === "pro";
}

/* The local copy above is only a cache for synchronous UI reads. The plan
   itself always comes from the server, which reads it back from Waffo. */
export async function fetchSession(): Promise<SessionInfo> {
  try {
    const response = await fetch("/api/auth/session", { cache: "no-store" });
    if (!response.ok) return { signedIn: false, plan: "free", error: "session_failed" };
    return (await response.json()) as SessionInfo;
  } catch {
    return { signedIn: false, plan: "free", error: "network" };
  }
}

export async function refreshEntitlement(): Promise<Entitlement> {
  let session: SessionInfo;
  try {
    const response = await fetch("/api/entitlement", { method: "POST", cache: "no-store" });
    session = (await response.json()) as SessionInfo;
  } catch {
    return readEntitlement();
  }

  const next: Entitlement =
    session.plan === "pro"
      ? {
          plan: "pro",
          account: session.user?.email ?? null,
          orderId: session.orderId ?? null,
          activatedAt: new Date().toISOString(),
        }
      : { plan: "free", account: session.user?.email ?? null };

  writeEntitlement(next);
  return next;
}

export async function signOut() {
  await fetch("/api/auth/session", { method: "DELETE" }).catch(() => undefined);
  clearEntitlement();
}
