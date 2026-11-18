import type { Metadata } from "next";
import TurkeyReservationsLayout from "@/app/turkey-reservations/layout";
import TurkeyReservationsClient from "@/components/turkey-reservations/TurkeyReservationsClient";
import ReservationStoreDialog from "@/components/reservations/ReservationStoreDialog";
import { getReservationStoreLocation } from "@/data/storeLocations";
import { getStaffTurkeyPassword, isStaffTurkeyAuthenticated } from "@/lib/staffTurkeyAuth";
import { getTurkeyReservationProducts } from "@/services/turkeyReservations";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Staff Turkey Reservations | Siesel's Meats", robots: { index: false, follow: false } };

export default async function StaffTurkeyReservationsPage({ searchParams }: { searchParams: Promise<{ store?: string; error?: string }> }) {
  const params = await searchParams;
  const store = getReservationStoreLocation(params.store);
  if (!await isStaffTurkeyAuthenticated()) {
    return <TurkeyReservationsLayout><section className="mx-auto my-12 w-full max-w-md px-5">
      <h2 className="font-heading text-2xl font-bold">Staff turkey ordering</h2>
      <p className="my-4">Enter the staff password to place a turkey reservation.</p>
      {!getStaffTurkeyPassword() ? <p role="status">Staff ordering is awaiting password setup.</p> : <form action="/staff/turkey-reservations/auth" method="post">
        {params.error && <p role="alert" className="mb-4 text-red-800">Incorrect password. Please try again.</p>}
        <input type="hidden" name="store" value={store?.id ?? ""} />
        <label className="block" htmlFor="staff-password">Staff password</label>
        <input className="my-3 w-full border border-neutral-700 p-3" id="staff-password" name="password" type="password" autoComplete="current-password" maxLength={1024} required />
        <button className="w-full bg-neutral-950 p-3 font-bold text-white" type="submit">Continue to staff ordering</button>
      </form>}
    </section></TurkeyReservationsLayout>;
  }
  const products = store ? await getTurkeyReservationProducts("turkey", store.id) : [];
  return <TurkeyReservationsLayout>
    <form className="flex items-center justify-between gap-4 bg-amber-50 px-5 py-3" action="/staff/turkey-reservations/auth" method="post">
      <p className="font-bold">Staff ordering — public turkey reservations are sold out.</p>
      <input type="hidden" name="action" value="logout" />
      <button className="shrink-0 underline" type="submit">Sign out</button>
    </form>
    <TurkeyReservationsClient key={store?.id ?? "choose-store"} staff products={products} awaitingStore={!store} initialStoreLocationId={store?.id} />
    {!store && <ReservationStoreDialog />}
  </TurkeyReservationsLayout>;
}
