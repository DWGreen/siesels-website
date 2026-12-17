import { getScheduledOrderingStatus } from "@/utils/reservationOrdering";
import { loadReservationSchedule } from "@/lib/reservationSchedule";
import { localHolidayOrderingEnabled, publicHolidayOrderingClosed } from "@/config/reservationAvailability";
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
  const status = schedule ? getScheduledOrderingStatus("roast", schedule) : undefined;
  if (status ? !status.isOpen : publicHolidayOrderingClosed) {
    return <RoastReservationsClient schedule={schedule} products={[]} awaitingStore />;
  }
  const params = await searchParams;
  const store = getReservationStoreLocation(params.store);
  if (!store) return <RoastReservationsClient schedule={schedule} products={[]} awaitingStore />;
  const products = await getRoastReservationProducts(store?.id);
  const sampleCatalog = localHolidayOrderingEnabled && !products.some(product =>
    product.variations.some(variation => variation.inStock && variation.stockManaged && (variation.stockQuantity ?? 0) > 0));
  return <RoastReservationsClient schedule={schedule} key={store.id} products={sampleCatalog ? localRoastProducts : products} initialStoreLocationId={store.id} sampleCatalog={sampleCatalog} />;
}
