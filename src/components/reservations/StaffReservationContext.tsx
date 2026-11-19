"use client";

import { createContext, type ReactNode } from "react";

export const StaffReservationContext = createContext<{ storeId?: string } | null>(null);

export function StaffReservationProvider({ storeId, children }: { storeId?: string; children: ReactNode }) {
  return <StaffReservationContext.Provider value={{ storeId }}>{children}</StaffReservationContext.Provider>;
}
