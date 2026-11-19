import { expect, it } from "vitest";
import { getPublicReservationOrderingStatus } from "@/utils/reservationOrdering";
import { holidayOrderingClosedMessage } from "./reservationAvailability";
it.each(["turkey", "turkey-breast", "roast", "ham"] as const)("closes public %s ordering", type => {
  expect(getPublicReservationOrderingStatus(type, new Date("2026-11-19T18:00:00Z")))
    .toEqual({ isOpen: false, message: holidayOrderingClosedMessage });
});
