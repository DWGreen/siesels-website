"use client";

import { useOrderingHref } from "@/components/reservations/StaffReservationContext";
import Image from "next/image";
import Link from "next/link";

type Props = {
  special?: { name: string; category: string; photo: string; price: string; starts?: string };
  hasWeekly?: boolean;
  hasWeekend?: boolean;
};

export default function FeatureGrid({ special, hasWeekly, hasWeekend }: Props) {
  const orderingHref = useOrderingHref();
  return (
    <section>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {/* Row 1 - Left: Weekly specials photo */}
        <div className="relative order-1 md:order-none aspect-[3/2] md:aspect-[4/3]">
          <Image
            src={special?.photo ?? "/images/hero/butcher.jpg"}
            unoptimized={special?.photo.startsWith("http")}
            alt={special?.name ?? "Butcher at work"}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>

        {/* Row 1 - Right: Specials CTA */}
        <div
          className="relative order-2 md:order-none flex aspect-[3/2] md:aspect-[4/3] items-center bg-[#6B4226] bg-cover bg-center px-6 py-12 md:px-[60px] md:py-14"
          style={{ backgroundImage: "url('/images/textures/wood-dark.optimized-911ef429f4.webp')" }}
        >
          <div className="mx-auto max-w-[600px] text-center text-white">
            <p className="font-barlow text-sm font-semibold uppercase tracking-[0.14em] md:text-xl">
              {special?.starts ? "Upcoming special · " + special.category : special ? "Featured special · " + special.category : "Iowa Meat Farms & Siesel’s"}
            </p>
            <h2 className="mt-3 font-zilla text-[42px] font-semibold leading-[1.02] text-white md:text-[clamp(40px,4vw,62px)]">
              {special?.name ?? "Store Specials"}
            </h2>
            {special?.starts && (
              <p className="mt-3 text-lg font-bold">Price starts {special.starts}</p>
            )}
            {special?.price && (
              <p className="mt-4 font-heading text-3xl font-bold text-[#f6e3b0] md:text-4xl">
                {special.price}
              </p>
            )}
            <div className="mt-6 flex flex-col items-center gap-3 md:mt-8">
              {(hasWeekly || !hasWeekend) && (
                <Link href={hasWeekly ? "/specials?tab=weekly" : "/specials"} className="btn-outline-white px-10 py-3 text-[1.05rem] md:text-[1.15rem]">
                  {hasWeekly ? "View Weekly Specials" : "View Specials"} &gt;
                </Link>
              )}
              {hasWeekend && (
                <Link href="/specials?tab=weekend" className="btn-outline-white px-10 py-3 text-[1.05rem] md:text-[1.15rem]">
                  View Weekend Specials &gt;
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Row 2 - Left: Specials CTA (on mobile this comes AFTER blueberries) */}
        <div
          className="relative order-4 md:order-none flex aspect-[3/2] md:aspect-[4/3] items-center bg-[#8B6914] bg-cover bg-center px-6 py-12 md:px-[60px] md:py-14"
          style={{ backgroundImage: "url('/images/textures/wood-dark.optimized-911ef429f4.webp')" }}
        >
          <div className="mx-auto w-full max-w-[600px] text-center text-white">
             <p className="font-barlow text-sm font-semibold uppercase tracking-[0.14em] md:text-xl">
              Now Available
            </p>
            <h2 className="font-zilla text-[42px] font-semibold leading-[1.02] text-white md:text-[58px]">
              Reserve Your<br/> Holiday Meats Online!
            </h2>
              <p className="mx-auto mt-4 max-w-[38ch] font-body text-base leading-relaxed text-white/90 md:max-w-[42ch] md:text-lg">
              Reserve your holiday meats in advance to ensure you have the perfect centerpiece for your festive meals.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:mt-8">
              <Link href={orderingHref("/holiday-meats")} className="btn-outline-white px-10 py-3 text-[1.05rem] md:text-[1.15rem]">
              Holiday Meats &gt;
              </Link>
             
            </div>
          </div>
        </div>

        {/* Row 2 - Right: Steak photo (on mobile this comes BEFORE specials) */}
        <div className="relative order-3 md:order-none aspect-[3/2] md:aspect-[4/3]">
          <Image
            src="/images/features/holiday_meats_bonein.optimized-bbf8dfecb2.webp"
            alt="Holiday turkey on a wooden cutting board with festive decorations"
            fill
            className="object-cover object-top"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>
     
      {/* Row 3 - Left: Events photo */}
        <div className="relative order-5 md:order-none aspect-[3/2] md:aspect-[4/3]">
          <Image
            src="/images/features/smoked_ham_event_feature.optimized-4dd91c7c10.webp"
            alt="Sliced smoked ham garnished with oranges, blueberries, and greens"
            fill
            className="object-cover object-top"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>

        {/* Row 3 - Right: Events CTA */}
        <div
          className="relative order-6 md:order-none flex aspect-[3/2] md:aspect-[4/3] items-center bg-[#6B4226] bg-cover bg-center px-6 py-12 md:px-[60px] md:py-14"
          style={{ backgroundImage: "url('/images/textures/wood-dark.optimized-911ef429f4.webp')" }}
        >
         <div className="mx-auto max-w-[600px] text-center text-white">
            <p className="font-barlow text-sm font-semibold uppercase tracking-[0.14em] md:text-xl">
              Siesels & Iowa
            </p>
            <h2 className="mt-3 font-zilla text-[42px] font-semibold leading-[1.02] text-white md:text-[62px]">
              December Events
            </h2>
            <p className="mx-auto mt-4 max-w-[38ch] font-body text-base leading-relaxed text-white/90 md:max-w-[42ch] md:text-lg">
              Join us for December tastings of our signature smoked hams and turkeys, handmade dips, baked beans, and potato salad.
            </p>
            <div className="mt-6 md:mt-8">
              <Link href="/events" className="btn-outline-white px-10 py-3 text-[1.05rem] md:text-[1.15rem]">
                Events &gt;
              </Link>
            </div>
          </div>
        </div>

        {/* Row 4 - Left: Specials CTA (on mobile this comes AFTER blueberries) */}
        <div
          className="relative order-8 md:order-none flex aspect-[3/2] md:aspect-[4/3] items-center bg-[#8B6914] bg-cover bg-center px-6 py-12 md:px-[60px] md:py-14"
          style={{ backgroundImage: "url('/images/textures/wood-dark.optimized-911ef429f4.webp')" }}
        >
          <div className="mx-auto w-full max-w-[600px] text-center text-white">
             <p className="font-barlow text-sm font-semibold uppercase tracking-[0.14em] md:text-xl">
             Good food. Great company.
            </p>
            <h2 className="font-zilla text-[42px] font-semibold leading-[1.02] text-white md:text-[58px]">
              Party Platters!
            </h2>
              <p className="mx-auto mt-4 max-w-[38ch] font-body text-base leading-relaxed text-white/90 md:max-w-[42ch] md:text-lg">
              We carry a variety of gourmet party trays, including deli sandwiches, Italian platters, and veggie assortments.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:mt-8">
              <Link href="/party-platters" className="btn-outline-white px-10 py-3 text-[1.05rem] md:text-[1.15rem]">
              Party Platters &gt;
              </Link>
             
            </div>
          </div>
        </div>

        {/* Row 2 - Right: Steak photo (on mobile this comes BEFORE specials) */}
        <div className="relative order-7 md:order-none aspect-[3/2] md:aspect-[4/3]">
          <Image
            src="/images/features/party-platters.optimized-231c491913.webp"
            alt="Gourmet party trays from Siesel's Meats"
            fill
            className="object-cover object-top"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>
 </div>

    </section>
  );
}
