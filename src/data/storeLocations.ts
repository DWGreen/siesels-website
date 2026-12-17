export type ReservationStoreLocation = {
  id: string;
  name: string;
  address: string;
  cityStateZip: string;
  phone: string;
  reservationReportEmail: string | null;
};

export const reservationStoreLocations: ReservationStoreLocation[] = [
  { id: "siesels-meats", name: "Siesel's Meats", address: "4131 Ashton Street", cityStateZip: "San Diego, CA 92109", phone: "(619) 275-1234", reservationReportEmail: null },
  { id: "iowa-meat-farms", name: "Iowa Meat Farms", address: "6041 Mission Gorge Rd", cityStateZip: "San Diego, CA 92120", phone: "(619) 281-5766", reservationReportEmail: null },
];

export function getReservationStoreLocation(id: string | undefined) {
  return reservationStoreLocations.find(location => location.id === id) ?? null;
}

export type ReservationType = "turkey" | "turkey-breast" | "roast" | "ham";
export type ReservationOrderingWindow = {
  startTime?: string | null;
  endTime?: string | null;
  startDate: string | null;
  endDate: string | null;
};

export const staffReservationPages: readonly ReservationType[] = ["turkey", "turkey-breast", "ham", "roast"];
export const publicReservationPages: readonly (ReservationType | "turducken")[] = ["ham", "roast", "turducken"];
export const publicHolidayOrderingEnabled = true;

export const reservationPagePaths = {
  turkey: "/turkey-reservations",
  "turkey-breast": "/turkey-breast-reservations",
  roast: "/roast-reservations",
  ham: "/ham-reservations",
  turducken: "/turducken",
} as const;

export const staffReservationPickupWindow: ReservationOrderingWindow = { startDate: null, endDate: null };

export const reservationOrderingWindows: Record<ReservationType, ReservationOrderingWindow> = {
  ham: { startDate: "2026-12-03", endDate: "2026-12-24" },
  turkey: { startDate: "2026-10-05", endDate: "2026-11-20" },
  "turkey-breast": { startDate: "2026-10-05", endDate: "2026-11-20" },
  roast: { startDate: "2026-12-03", endDate: "2026-12-24" },
};

export const reservationPickupWindows: Record<ReservationType, ReservationOrderingWindow> = {
  ham: { startDate: "2026-12-19", endDate: "2026-12-24" },
  turkey: { startDate: "2026-11-20", endDate: "2026-11-25" },
  "turkey-breast": { startDate: "2026-11-20", endDate: "2026-11-25" },
  roast: { startDate: null, endDate: "2026-12-31" },
};
