import Link from "next/link";
import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import InteriorHero from "@/components/sections/InteriorHero";
import HolidayMeatCards from "@/components/holiday-meats/HolidayMeatCards";
import { StaffBar, StaffLogin } from "@/components/reservations/StaffAccess";
import { StaffReservationProvider } from "@/components/reservations/StaffReservationContext";
import type { StaffPageParams } from "@/components/reservations/StaffReservationPage";
import { holidayMeats } from "@/data/holidayMeats";
import { getReservationStoreLocation, staffReservationPages } from "@/data/storeLocations";
import { getStaffSession } from "@/lib/staffAuth";
import { loadReservationSchedules } from "@/lib/reservationSchedule";
import { getScheduledOrderingStatus } from "@/utils/reservationOrdering";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Staff Holiday Ordering", robots: { index: false, follow: false } };

export default async function StaffPage({ searchParams }: StaffPageParams) {
  const params = await searchParams;
  const store = getReservationStoreLocation(params.store);
  const session = await getStaffSession();
  if (!session) return <StaffLogin storeId={store?.id} error={params.error} />;

  const schedules = await loadReservationSchedules();
  const meats = holidayMeats.flatMap(meat => {
    if (meat.type === "turducken" || !staffReservationPages.includes(meat.type)) return [];
    const schedule = schedules?.[meat.type];
    const open = !schedules || (schedule && getScheduledOrderingStatus(meat.type, schedule).isOpen);
    return [{
      ...meat,
      href: `/staff${meat.href}${store ? `?store=${encodeURIComponent(store.id)}` : ""}`,
      actionLabel: open ? "Take reservation" : "Ordering closed",
    }];
  });

  return (
    <StaffReservationProvider storeId={store?.id}>
      <div className="flex min-h-svh flex-col">
        <Header />
        <main id="main-content" className="flex flex-1 flex-col">
          <InteriorHero title="Holiday Meats" backgroundImage="/images/hero/holiday-meats.optimized-6e8e596523.webp" backgroundAlt="Holiday meats from Siesel's Meats" showMasterLogo />
          <StaffBar name={session.name} />
          <div className="bg-white px-5 py-10 text-neutral-950 sm:px-8 lg:py-14">
            <div className="mx-auto max-w-7xl">
              <header className="mb-8 text-center">
                <h2 className="font-heading text-4xl font-bold uppercase tracking-[0.08em] sm:text-5xl">Staff Reservations</h2>
                <p className="mt-3 font-serif text-neutral-700">{store ? `Pickup at ${store.name}` : "Choose a holiday meat, then select the pickup store."}</p>
                {store && <Link href="/staff" className="mt-2 inline-block underline">Change pickup store</Link>}
              </header>
              <HolidayMeatCards meats={meats} />
            </div>
          </div>
        </main>
        <div className="bg-footer-texture"><Footer /></div>
      </div>
    </StaffReservationProvider>
  );
}
