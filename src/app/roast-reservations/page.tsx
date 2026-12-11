import { loadReservationSchedule } from "@/lib/reservationSchedule";
import HolidayOrderingClosed from "@/components/reservations/HolidayOrderingClosed";
import { localHolidayOrderingEnabled, publicHolidayOrderingClosed } from "@/config/reservationAvailability";
import ReservationStoreDialog from "@/components/reservations/ReservationStoreDialog";
import { getReservationStoreLocation } from "@/data/storeLocations";
import { localRoastProducts } from "@/data/localHolidayReservationProducts";
import type { Metadata } from "next";
import RoastReservationsClient from "@/components/roast-reservations/RoastReservationsClient";
import { getRoastReservationProducts } from "@/services/roastReservations";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Standing Rib Roast Reservations | Siesel's Meats",
  description: "Reserve a standing rib roast by cut and grade for pickup at Siesel's Meats.",
};

export default async function RoastReservationsPage({ searchParams }: { searchParams: Promise<{ store?: string }> }) {
  const schedule = await loadReservationSchedule("roast");
  if (!schedule && publicHolidayOrderingClosed) return <div className="bg-white px-5 py-10"><HolidayOrderingClosed /></div>;
  const params = await searchParams;
  const store = getReservationStoreLocation(params.store);
  if (!store) {
    return (
      <>
        <RoastReservationsClient schedule={schedule} products={[]} awaitingStore />
        <ReservationStoreDialog />
      </>
    );
  }
  const products = await getRoastReservationProducts(store?.id);
  const sampleCatalog = localHolidayOrderingEnabled && !products.some(product =>
    product.variations.some(variation => variation.inStock && variation.stockManaged && (variation.stockQuantity ?? 0) > 0));
  return <RoastReservationsClient schedule={schedule} key={store.id} products={sampleCatalog ? localRoastProducts : products} initialStoreLocationId={store.id} sampleCatalog={sampleCatalog} />;
}
