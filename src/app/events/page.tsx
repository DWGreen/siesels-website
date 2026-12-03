import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import { CalendarDays } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import InteriorHero from "@/components/sections/InteriorHero";

export const metadata: Metadata = {
  title: "Events | Siesel's Meats",
  description:
    "Join Siesel's Meats for tastings, butcher demonstrations, and seasonal events in San Diego.",
};

type EventItem = {
  title: string;
  date: string;
  dateLabel: string;
  description: ReactNode;
  image: { src: string; alt: string };
};

const events: EventItem[] = [
  {
    title: "Our Signature Smoked Hams",
    date: "2026-12-12",
    image: { src: "/images/events/smoked_ham_event.optimized-a1a586bacb.webp", alt: "Sliced smoked ham garnished with oranges, blueberries, and greens" },
    dateLabel: "Saturday, December 12, 2026",
    description: (
      <>
        <strong>Come taste our signature holiday favorite!</strong> We start with a premium Kruse bone-in ham, hand score it,
        and double smoke it in our own smokers for deep, smoky flavor and a tender, juicy bite. Join us for a sample and
        discover what makes this <strong>Iowa Meat Farms and Siesel’s Meats signature exclusive</strong> a delicious centerpiece
        for your holiday table.
      </>
    ),
  },
  {
    title: "Our Signature Smoked Turkeys",
    date: "2026-12-13",
    image: { src: "/images/events/smoked_turkey_event.optimized-ada442e447.webp", alt: "Whole smoked turkey on a platter with apples and herbs" },
    dateLabel: "Sunday, December 13, 2026",
    description: (
      <>
        <strong>Stop by for a taste of our in-house smoked turkeys!</strong> Enjoy the savory, smoky flavor that makes this holiday
        favorite something special. Whether you’re planning a traditional family dinner or adding variety to your holiday
        buffet, come sample a delicious centerpiece worthy of your celebration.
      </>
    ),
  },
  {
    title: "Our Signature Famous Dips",
    date: "2026-12-19",
    image: { src: "/images/events/dipping_sauce_event.optimized-338302ae9e.webp", alt: "Bowl of dip served with crackers, toast, and vegetables" },
    dateLabel: "Saturday, December 19, 2026",
    description: (
      <>
        <strong>Take a dip into delicious holiday entertaining!</strong> Join us to sample our signature handmade dips,
        featuring favorites like <strong>French onion, buffalo, jalapeño artichoke, and feta cheese</strong>. Perfect with chips,
        crackers, fresh vegetables, or bread, these flavorful favorites make an inviting start to any gathering. Come taste
        and find your favorite for the holidays!
      </>
    ),
  },
  {
    title: "Our Signature Baked Beans and Potato Salad",
    date: "2026-12-20",
    image: { src: "/images/events/potato_salad_event.optimized-05b382cecc.webp", alt: "Bowl of herb-dressed baby potatoes" },
    dateLabel: "Sunday, December 20, 2026",
    description: (
      <>
        <strong>Come taste two of our famous deli favorites!</strong> Join us to sample <strong>our handmade potato salad and
        baked beans</strong>, made with care and full of homemade flavor. These classic sides pair beautifully with our smoked
        hams, smoked turkeys, and your favorite meats. Stop by for a taste and let our deli help complete your holiday meal!
      </>
    ),
  },
];

export default function EventsPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <main id="main-content" className="flex flex-1 flex-col">
        <InteriorHero
          title="Events"
          backgroundImage="/images/hero/events_new.optimized-c7ec7df47c.webp"
          backgroundAlt="Butcher at work at Siesel's Meats"
          showMasterLogo={true}
          overlayOpacity={0}
          mobileObjectPosition="100% center"
        />

        <section aria-labelledby="events-heading" className="bg-white">
          <div className="mx-auto max-w-7xl px-6 py-16 text-center lg:px-10 lg:py-20">
            <div className="mb-4 flex justify-center">
              <CalendarDays aria-hidden="true" className="size-10 text-brand-black" />
            </div>
            <h2
              id="events-heading"
              className="text-center font-barlow text-[40px] font-bold uppercase leading-tight tracking-[0.12em] text-brand-black md:text-[50px]"
            >
              Upcoming Events
            </h2>
          </div>

          <div className="grid gap-2 bg-white px-2 pb-2">
            {events.map((event, index) => (
              <article key={event.date} className="grid w-full items-stretch gap-2 lg:min-h-[430px] lg:grid-cols-2">
                <div
                  className={`relative min-h-[280px] overflow-hidden sm:min-h-[360px] lg:min-h-full ${
                    index % 2 === 1 ? "lg:order-2" : ""
                  }`}
                >
                  <Image
                    src={event.image.src}
                    alt={event.image.alt}
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 hover:scale-[1.02]"
                  />
                </div>
                <div
                  className={`flex items-center px-6 py-12 sm:px-10 lg:px-16 lg:py-16 ${
                    index % 2 === 0 ? "bg-[#f4f1eb]" : "bg-white"
                  }`}
                >
                  <div className="max-w-xl">
                    <time dateTime={event.date} className="mb-6 flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-[0.12em] text-brand-wood">
                      <CalendarDays aria-hidden="true" className="size-5 shrink-0" />
                      {event.dateLabel}
                    </time>
                    <h3 className="font-barlow text-4xl font-bold uppercase leading-tight text-brand-black sm:text-5xl">
                      {event.title}
                    </h3>
                    <div aria-hidden="true" className="my-6 h-0.5 w-16 bg-brand-wood" />
                    <p className="font-body text-base leading-8 text-brand-black/75 sm:text-lg">
                      {event.description}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <div className="bg-footer-texture">
        <Footer />
      </div>
    </div>
  );
}
