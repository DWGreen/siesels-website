import { getScheduledOrderingStatus } from "@/utils/reservationOrdering";
import { loadReservationSchedule } from "@/lib/reservationSchedule";
import { publicHolidayOrderingClosed } from "@/config/reservationAvailability";
import { getReservationStoreLocation } from "@/data/storeLocations";
import type { Metadata } from "next";
import TurkeyBreastReservationsClient from "@/components/turkey-breast-reservations/TurkeyBreastReservationsClient";
import { getTurkeyReservationProducts } from "@/services/turkeyReservations";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Turkey Breast Reservations | Siesel's Meats",
  description: "Reserve turkey breast by weight range for pickup at Siesel's Meats or Iowa Meat Farms.",
};

export default async function TurkeyBreastReservationsPage({ searchParams }: { searchParams: Promise<{ store?: string }> }) {
  const schedule = await loadReservationSchedule("turkey-breast");
  const status = schedule ? getScheduledOrderingStatus("turkey-breast", schedule) : undefined;
  if (status ? !status.isOpen : publicHolidayOrderingClosed) {
    return <TurkeyBreastReservationsClient schedule={schedule} products={[]} awaitingStore />;
  }
  const params = await searchParams;
  const store = getReservationStoreLocation(params.store);
  if (!store) return <TurkeyBreastReservationsClient schedule={schedule} products={[]} awaitingStore />;
  const products = await getTurkeyReservationProducts("turkey-breast", store?.id);
  return <TurkeyBreastReservationsClient schedule={schedule} key={store?.id ?? "legacy"} products={products} initialStoreLocationId={store?.id} />;
}