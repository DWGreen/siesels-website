import { loadReservationSchedule } from "@/lib/reservationSchedule";
import { notFound } from "next/navigation";
import { StaffReservationProvider } from "./StaffReservationContext";
import TurkeyLayout from "@/app/turkey-reservations/layout";
import TurkeyBreastLayout from "@/app/turkey-breast-reservations/layout";
import HamLayout from "@/app/ham-reservations/layout";
import RoastLayout from "@/app/roast-reservations/layout";
import TurkeyClient from "@/components/turkey-reservations/TurkeyReservationsClient";
import TurkeyBreastClient from "@/components/turkey-breast-reservations/TurkeyBreastReservationsClient";
import HamClient from "@/components/ham-reservations/HamReservationsClient";
import RoastClient from "@/components/roast-reservations/RoastReservationsClient";
import ReservationStoreDialog from "./ReservationStoreDialog";
import { getReservationStoreLocation, staffReservationPages, type ReservationType } from "@/data/storeLocations";
import { StaffBar, StaffLogin } from "./StaffAccess";
import { getStaffSession } from "@/lib/staffAuth";
import { getTurkeyReservationProducts } from "@/services/turkeyReservations";
import { getHamReservationProducts } from "@/services/hamReservations";
import { getRoastReservationProducts } from "@/services/roastReservations";

const layouts = { turkey: TurkeyLayout, "turkey-breast": TurkeyBreastLayout, ham: HamLayout, roast: RoastLayout };
export type StaffPageParams = { searchParams: Promise<{ store?: string; error?: string }> };

export default async function StaffReservationPage({ type, searchParams }: StaffPageParams & { type: ReservationType }) {
  if (!staffReservationPages.includes(type)) notFound();
  const params = await searchParams;
  const store = getReservationStoreLocation(params.store);
  const Layout = layouts[type];
  const session = await getStaffSession();
  if (!session) {
    return <StaffLogin type={type} storeId={store?.id} error={params.error} />;
  }
  const props = { staff: true, schedule: await loadReservationSchedule(type), awaitingStore: !store, initialStoreLocationId: store?.id };
  let form;
  if (type === "ham") form = <HamClient {...props} products={(store ? await getHamReservationProducts(store.id) : [])} />;
  else if (type === "roast") form = <RoastClient {...props} products={(store ? await getRoastReservationProducts(store.id) : [])} />;
  else {
    const products = (store ? await getTurkeyReservationProducts(type, store.id) : []);
    form = type === "turkey" ? <TurkeyClient {...props} products={products} /> : <TurkeyBreastClient {...props} products={products} />;
  }
  return <StaffReservationProvider storeId={store?.id}><Layout>
    <StaffBar name={session.name} />
    <div key={store?.id ?? "choose-store"}>{form}</div>
    {!store && <ReservationStoreDialog />}
  </Layout></StaffReservationProvider>;
}
