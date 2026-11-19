// Public closure does not modify inventory or staff ordering.
export const publicHolidayOrderingClosed = true;
export const holidayOrderingClosedMessage = "Online orders for holiday meats are now closed. Some in-store stock remains. Please call for availability.";
// Retained for compatibility with existing turkey-only imports.
export const publicTurkeyReservationsSoldOut = publicHolidayOrderingClosed;
export const turkeySoldOutMessage = holidayOrderingClosedMessage;
