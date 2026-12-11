import type { ReservationType } from "@/data/storeLocations";
import type { ReservationSchedule } from "@/utils/reservationOrdering";

const unavailable: ReservationSchedule = {
  enabled: false,
  ordering: { startDate: null, endDate: null },
  pickup: { startDate: null, endDate: null },
};

async function loadSchedules(): Promise<Partial<Record<ReservationType, ReservationSchedule>> | undefined> {
  const origin = process.env.WP_API_URL ?? process.env.NEXT_PUBLIC_WP_URL;
  if (!origin || process.env.NODE_ENV === "test") return undefined;

  try {
    const response = await fetch(`${origin.replace(/\/$/, "")}/wp-json/siesels/v1/reservation-schedule`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) return undefined; // Older backend during rollout.
    if (response.ok) {
      return (await response.json()) ?? {};
    }
  } catch {
    // Fail closed when the current schedule cannot be read.
  }
  return {};
}

export async function loadReservationSchedule(type: ReservationType): Promise<ReservationSchedule | undefined> {
  const schedules = await loadSchedules();
  if (!schedules) return undefined;
  const schedule = schedules[type];
  return typeof schedule?.enabled === "boolean" && schedule.ordering && schedule.pickup ? schedule : unavailable;
}

export { loadSchedules as loadReservationSchedules };
