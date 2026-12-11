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
import { getStaffTurkeyPassword, isStaffTurkeyAuthenticated } from "@/lib/staffTurkeyAuth";
import { getTurkeyReservationProducts } from "@/services/turkeyReservations";
import { getHamReservationProducts } from "@/services/hamReservations";
import { getRoastReservationProducts } from "@/services/roastReservations";

const types = { turkey: "Turkey", "turkey-breast": "Turkey Breast", ham: "Ham", roast: "Rib Roast" };
const layouts = { turkey: TurkeyLayout, "turkey-breast": TurkeyBreastLayout, ham: HamLayout, roast: RoastLayout };
export type StaffPageParams = { searchParams: Promise<{ store?: string; error?: string }> };

export default async function StaffReservationPage({ type, searchParams }: StaffPageParams & { type: ReservationType }) {
  if (!staffReservationPages.includes(type)) notFound();
  const params = await searchParams;
  const store = getReservationStoreLocation(params.store);
  const Layout = layouts[type];
  const authAction = "/staff/turkey-reservations/auth";
  if (!await isStaffTurkeyAuthenticated()) {
    return <StaffReservationProvider storeId={store?.id}><Layout><section className="mx-auto my-12 w-full max-w-md px-5">
      <h2 className="font-heading text-2xl font-bold">Staff {types[type].toLowerCase()} ordering</h2>
      <p className="my-4">Enter the staff password to place a holiday reservation.</p>
      {!getStaffTurkeyPassword() ? <p role="status">Staff ordering is awaiting password setup.</p> : <form action={authAction} method="post">
        {params.error && <p role="alert" className="mb-4 text-red-800">Incorrect password. Please try again.</p>}
        <input type="hidden" name="type" value={type} /><input type="hidden" name="store" value={store?.id ?? ""} />
        <label className="block" htmlFor="staff-password">Staff password</label>
        <input className="my-3 w-full border border-neutral-700 p-3" id="staff-password" name="password" type="password" autoComplete="current-password" maxLength={1024} required />
        <button className="w-full bg-neutral-950 p-3 font-bold text-white" type="submit">Continue to staff ordering</button>
      </form>}
    </section></Layout></StaffReservationProvider>;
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
    <div className="bg-amber-50 px-5 py-4">
      <form className="flex items-center justify-between gap-4" action={authAction} method="post">
        <p className="font-bold">Staff holiday ordering — confirm in-store availability before placing an order.</p>
        <input type="hidden" name="type" value={type} /><input type="hidden" name="action" value="logout" />
        <button className="shrink-0 underline" type="submit">Sign out</button>
      </form>
    </div>
    <div key={store?.id ?? "choose-store"}>{form}</div>
    {!store && <ReservationStoreDialog />}
  </Layout></StaffReservationProvider>;
}
