import { publicHolidayOrderingEnabled } from "@/data/storeLocations";

// Public closure does not modify inventory or staff ordering.
export const localHolidayOrderingEnabled = process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_LOCAL_HOLIDAY_ORDERING === "true";

export const publicHolidayOrderingClosed = !publicHolidayOrderingEnabled && !localHolidayOrderingEnabled;
export const holidayOrderingClosedMessage = "Online orders for holiday meats are now closed. Some in-store stock remains. Please call for availability.";
// Retained for compatibility with existing turkey-only imports.
export const publicTurkeyReservationsSoldOut = publicHolidayOrderingClosed;
export const turkeySoldOutMessage = holidayOrderingClosedMessage;
