"use client";

import { reservationPagePaths, staffReservationPages } from "@/data/storeLocations";
import { createContext, useContext, useEffect, type ReactNode } from "react";

export const StaffReservationContext = createContext<{ storeId?: string } | null>(null);

export function StaffReservationProvider({ storeId, children }: { storeId?: string; children: ReactNode }) {
  return <StaffReservationContext.Provider value={{ storeId }}>{children}</StaffReservationContext.Provider>;
}

// Only the server decides whether to render this provider. No credentials enter React.
export function StaffSession({ expiresAt, children }: { expiresAt: number; children: ReactNode }) {
  useEffect(() => {
    const leave = () => window.location.reload();

    const check = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/staff/session", { cache: "no-store" });
        if (response.ok && !(await response.json()).authenticated) leave();
      } catch {
        // Every protected request independently checks the session on the server.
      }
    };
    const timer = window.setTimeout(check, Math.max(1000, expiresAt - Date.now() + 500));
    const interval = window.setInterval(check, 60_000);
    const restore = (event: PageTransitionEvent) => { if (event.persisted) void check(); };
    window.addEventListener("pageshow", restore);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [expiresAt]);

  return <StaffReservationProvider>{children}</StaffReservationProvider>;
}

export function useOrderingHref() {
  const staff = useContext(StaffReservationContext);
  return (href: string) => {
    if (!staff) return href;
    const store = staff.storeId ? `?store=${encodeURIComponent(staff.storeId)}` : "";
    if (href === "/holiday-meats" || href === "/staff") return `/staff${store}`;
    return staffReservationPages.some(type => reservationPagePaths[type] === href)
      ? `/staff${href}${store}` : href;
  };
}
