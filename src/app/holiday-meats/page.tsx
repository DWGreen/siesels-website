import { loadReservationSchedules } from "@/lib/reservationSchedule";
import { getScheduledOrderingStatus } from "@/utils/reservationOrdering";
import { holidayMeats } from "@/data/holidayMeats";
import { publicReservationPages } from "@/data/storeLocations";
import type { Metadata } from "next";
import HolidayMeatCards from "@/components/holiday-meats/HolidayMeatCards";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import InteriorHero from "@/components/sections/InteriorHero";
import { publicHolidayOrderingClosed } from "@/config/reservationAvailability";
import HolidayOrderingClosed from "@/components/reservations/HolidayOrderingClosed";

export const metadata: Metadata = {
  title: "Holiday Meats | Siesel's Meats",
  description: "Explore holiday ham, standing rib roast, and turducken at Siesel's Meats.",
};

export default async function HolidayMeatsPage() {
  const schedules = await loadReservationSchedules();
  const meats = holidayMeats.flatMap<(typeof holidayMeats)[number] & { orderingClosed?: boolean }>(meat => {
    if (meat.type === "turducken") return [meat];
    const schedule = schedules?.[meat.type];
    if (!schedule && !publicReservationPages.includes(meat.type)) return [];
    if (schedule && !schedule.enabled && !publicReservationPages.includes(meat.type)) return [];
    return [{ ...meat, orderingClosed: schedule ? !getScheduledOrderingStatus(meat.type, schedule).isOpen : publicHolidayOrderingClosed }];
  });
  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <main id="main-content" className="flex flex-1 flex-col">
        <InteriorHero
          title="Holiday Meats"
          backgroundImage="/images/hero/holiday-meats.optimized-6e8e596523.webp"
          backgroundAlt="Holiday meats from Siesel's Meats"
          showMasterLogo={true}
        />
        <div className="bg-white px-5 py-10 text-neutral-950 sm:px-8 lg:py-14">
          <div className="mx-auto max-w-7xl">
            {!schedules && publicHolidayOrderingClosed && <HolidayOrderingClosed />}
            <header className="mb-8 text-center">
              <p className="flex items-center justify-center gap-4 font-heading text-xs font-bold uppercase tracking-[0.24em] text-[#9d321e]">
                <span aria-hidden="true" className="h-px w-12 bg-[#9d321e] sm:w-24" />
                Reserve Your Holiday Favorites
                <span aria-hidden="true" className="h-px w-12 bg-[#9d321e] sm:w-24" />
              </p>
              <h2 className="mt-3 font-heading text-4xl font-bold uppercase tracking-[0.08em] sm:text-5xl">The Holiday Table</h2>
              <p className="mx-auto mt-3 max-w-xl font-serif text-base leading-6 text-neutral-700 sm:text-lg">
                Explore our holiday meats and reserve your favorites for pickup.
              </p>
            </header>
            <HolidayMeatCards meats={meats} />
          </div>
        </div>
      </main>
      <div className="bg-footer-texture">
        <Footer />
      </div>
    </div>
  );
}
