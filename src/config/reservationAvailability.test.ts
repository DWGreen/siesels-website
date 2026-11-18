import { expect, it } from "vitest";
import { getPublicReservationOrderingStatus } from "@/utils/reservationOrdering";

it("closes public whole-turkey reservations while leaving other types on their calendar", () => {
  const now = new Date("2026-11-18T18:00:00Z");
  expect(getPublicReservationOrderingStatus("turkey", now)).toEqual({ isOpen: false, message: "Diestel Turkey Reservations Are Sold Out" });
  for (const type of ["turkey-breast", "roast", "ham"] as const) {
    expect(getPublicReservationOrderingStatus(type, now).isOpen).toBe(true);
  }
});
