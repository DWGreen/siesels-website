import { loadReservationSchedule } from "@/lib/reservationSchedule";
import HolidayOrderingClosed from "@/components/reservations/HolidayOrderingClosed";
import { publicHolidayOrderingClosed } from "@/config/reservationAvailability";
import ReservationStoreDialog from "@/components/reservations/ReservationStoreDialog";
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
  if (!schedule && publicHolidayOrderingClosed) return <div className="bg-white px-5 py-10"><HolidayOrderingClosed /></div>;
  const params = await searchParams;
  const store = getReservationStoreLocation(params.store);
  if (!store) {
    return (
      <>
        <TurkeyBreastReservationsClient schedule={schedule} products={[]} awaitingStore />
        <ReservationStoreDialog />
      </>
    );
  }
  const products = await getTurkeyReservationProducts("turkey-breast", store?.id);
  return <TurkeyBreastReservationsClient schedule={schedule} key={store?.id ?? "legacy"} products={products} initialStoreLocationId={store?.id} />;
}