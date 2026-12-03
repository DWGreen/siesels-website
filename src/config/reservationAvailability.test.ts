import { expect, it } from "vitest";
import { getPublicReservationOrderingStatus, isReservationPickupDateAllowed } from "@/utils/reservationOrdering";
import { holidayOrderingClosedMessage } from "./reservationAvailability";
it.each(["turkey", "turkey-breast"] as const)("closes public %s ordering", type => {
  expect(getPublicReservationOrderingStatus(type, new Date("2026-12-19T18:00:00Z")))
    .toEqual({ isOpen: false, message: holidayOrderingClosedMessage });
});

it.each(["roast", "ham"] as const)("opens public %s ordering December 3 through 24 in Pacific time", type => {
  for (const [date, open] of [
    ["2026-12-03T07:59:59Z", false],
    ["2026-12-03T08:00:00Z", true],
    ["2026-12-25T07:59:59Z", true],
    ["2026-12-25T08:00:00Z", false],
  ] as const) {
    expect(getPublicReservationOrderingStatus(type, new Date(date)).isOpen).toBe(open);
  }
});

it.each(["roast", "ham"] as const)("allows public %s pickup December 19 through 24", type => {
  const now = new Date("2026-12-03T18:00:00Z");
  for (const [date, allowed] of [
    ["2026-12-18", false],
    ["2026-12-19", true],
    ["2026-12-24", true],
    ["2026-12-25", false],
  ] as const) {
    expect(isReservationPickupDateAllowed(type, date, now)).toBe(allowed);
  }
});
