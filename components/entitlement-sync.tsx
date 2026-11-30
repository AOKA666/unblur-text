"use client";

import { useEffect } from "react";
import { refreshEntitlement } from "@/lib/entitlement";

/* Keeps the cached Pro state aligned with the server: once on load, and again
   whenever the tab regains focus (someone may have paid in another window). */
export function EntitlementSync() {
  useEffect(() => {
    void refreshEntitlement();

    const onFocus = () => {
      void refreshEntitlement();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  return null;
}
