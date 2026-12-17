import { publicHolidayOrderingEnabled, reservationOrderingWindows, reservationPickupWindows, publicReservationPages, ReservationOrderingWindow, ReservationType } from "@/data/storeLocations";
import { publicHolidayOrderingClosed, holidayOrderingClosedMessage, localHolidayOrderingEnabled } from "@/config/reservationAvailability";

export function getPublicReservationOrderingStatus(type: ReservationType, now = new Date()) {
  if (publicHolidayOrderingClosed || !publicReservationPages.includes(type)) {
    return { isOpen: false, message: holidayOrderingClosedMessage };
  }
  return !publicHolidayOrderingEnabled && localHolidayOrderingEnabled && (type === "ham" || type === "roast") ? { isOpen: true, message: null } : getReservationOrderingStatus(type, now);
}

function validDate(date: string | null) {
  if (date === null) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function validWindow(window: ReservationOrderingWindow) {
  return validDate(window.startDate) && validDate(window.endDate) &&
    !(window.startDate && window.endDate && window.startDate > window.endDate);
}

export function getReservationOrderingStatus(
  type: ReservationType,
  now = new Date(),
  window: ReservationOrderingWindow = reservationOrderingWindows[type]
) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (name: string) => parts.find(entry => entry.type === name)?.value;
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  const label = { turkey: "Diestel Turkey", "turkey-breast": "Turkey Breast", roast: "Rib Roast", ham: "Holiday Ham" }[type];
  const formatDate = (date: string) => new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

  const time = `${part("hour")}:${part("minute")}`;
  const { startTime, endTime } = window;
  const validTime = (value?: string | null) => value == null || /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  const formatTime = (value?: string | null) => {
    if (!value) return "";
    const hour = Number(value.slice(0, 2));
    return ` at ${hour % 12 || 12}:${value.slice(3)} ${hour < 12 ? "AM" : "PM"} PT`;
  };
  if (!validWindow(window) || !validTime(startTime) || !validTime(endTime) ||
      (startTime && !window.startDate) || (endTime && !window.endDate) ||
      (window.startDate === window.endDate && (startTime ?? "00:00") >= (endTime ?? "24:00"))) {
    return { isOpen: false, message: "Online ordering is temporarily unavailable." };
  }
  if (window.startDate && (today < window.startDate || (today === window.startDate && time < (startTime ?? "00:00")))) {
    return { isOpen: false, message: `Online Ordering Opens ${formatDate(window.startDate)}${formatTime(startTime)}` };
  }
  if (window.endDate && (today > window.endDate || (today === window.endDate && time >= (endTime ?? "24:00")))) {
    return { isOpen: false, message: `${label} Online Ordering Is Closed` };
  }
  return {
    isOpen: true,
    message: window.endDate ? `${label} Ordering Closes ${formatDate(window.endDate)}${formatTime(endTime)}` : null,
  };
}

export function getReservationPickupDateBounds(
  type: ReservationType,
  now = new Date(),
  window: ReservationOrderingWindow = reservationPickupWindows[type]
) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (name: string) => parts.find(entry => entry.type === name)?.value;
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  if (!publicHolidayOrderingEnabled && localHolidayOrderingEnabled && (type === "roast" || type === "ham") && window === reservationPickupWindows[type]) {
    return { minDate: today };
  }
  if (!validWindow(window)) {
    return { minDate: "9999-12-31", maxDate: "0001-01-01" };
  }

  return {
    minDate: window.startDate && window.startDate > today ? window.startDate : today,
    maxDate: window.endDate ?? undefined,
  };
}

export function isReservationPickupDateAllowed(
  type: ReservationType,
  date: string,
  now = new Date(),
  window: ReservationOrderingWindow = reservationPickupWindows[type]
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return false;

  const { minDate, maxDate } = getReservationPickupDateBounds(type, now, window);
  return date >= minDate && (!maxDate || date <= maxDate);
}

export type ReservationSchedule = {
  enabled: boolean;
  ordering: ReservationOrderingWindow;
  pickup: ReservationOrderingWindow;
};

export function getScheduledOrderingStatus(type: ReservationType, schedule: ReservationSchedule, now = new Date()) {
  return schedule.enabled ? getReservationOrderingStatus(type, now, schedule.ordering) :
    { isOpen: false, message: holidayOrderingClosedMessage };
}
