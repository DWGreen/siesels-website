import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/sections/Hero";
import AboutIntro from "@/components/sections/AboutIntro";
import FeatureGrid from "@/components/sections/FeatureGrid";
import Locations from "@/components/sections/Locations";
import InstagramGallery from "@/components/sections/InstagramGallery";

import { loadWeeklyAds } from "@/lib/weeklyAds";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const ads = await loadWeeklyAds((await searchParams).date);
  const ad = ads?.find((a) => a.kind === "weekly") ?? ads?.[0];
  const items = ad?.pages.flatMap((page) => page.items) ?? [];
  const mainItem = items.find((item) => item.featured) ?? items[0];
  const photo = ad?.start === "2026-12-26" && mainItem?.name === "Flank Steak"
    ? "/images/ad-images/2026-12-24.webp"
    : ad?.start === "2026-12-04" && mainItem?.name.includes("Standing Rib Roast")
      ? "/images/ad-images/2026-12-04.webp"
      : mainItem?.src;
  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <main id="main-content" className="flex flex-1 flex-col gap-2">
        <Hero />
        <AboutIntro />
        <FeatureGrid
          special={mainItem && photo ? {
            name: mainItem.name,
            category: mainItem.category,
            price: mainItem.price,
            starts: ad?.preview ? new Date(ad.start + "T12:00:00Z").toLocaleDateString("en-US", {
              month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
            }) : undefined,
            photo,
          } : undefined}
          hasWeekly={ads?.some((a) => a.kind === "weekly")}
          hasWeekend={ads?.some((a) => a.kind === "weekend")}
        />
        <Locations />
      </main>
      <div className="bg-footer-texture">
        <section aria-label="Instagram gallery"><InstagramGallery /></section>
        <Footer />
      </div>
    </div>
  );
}
