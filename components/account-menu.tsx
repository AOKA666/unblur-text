"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LogIn, LogOut } from "lucide-react";
import { fetchSession, signOut, type SessionInfo } from "@/lib/entitlement";

function initials(email: string) {
  return email.trim().slice(0, 1).toUpperCase() || "G";
}

export function AccountMenu() {
  const pathname = usePathname();
  const [session, setSession] = useState<SessionInfo | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      fetchSession().then((info) => {
        if (active) setSession(info);
      });
    };
    load();
    window.addEventListener("ut:entitlement-changed", load);
    return () => {
      active = false;
      window.removeEventListener("ut:entitlement-changed", load);
    };
  }, []);

  if (!session) return null;
  if (!session.signedIn && !session.authEnabled) return null;

  if (!session.signedIn) {
    const next = pathname || "/pricing";
    return (
      <a
        href={`/api/auth/google/start?next=${encodeURIComponent(next)}`}
        className="inline-flex items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-ink"
      >
        <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
        Sign in
      </a>
    );
  }

  const email = session.user?.email ?? "";
  return (
    <div className="flex items-center gap-2">
      {session.plan === "pro" ? (
        <span className="hidden rounded-full bg-signal px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white sm:inline">
          Pro
        </span>
      ) : null}
      <span
        className="grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-[12px] font-medium"
        title={email}
        aria-label={`Signed in as ${email}`}
      >
        {initials(email)}
      </span>
      <button
        type="button"
        onClick={async () => {
          await signOut();
          window.location.reload();
        }}
        className="inline-flex items-center gap-1.5 text-[12.5px] text-muted transition-colors hover:text-ink"
      >
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Sign out</span>
      </button>
    </div>
  );
}
