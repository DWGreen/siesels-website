"use client";

import Image from "next/image";
import { useLayoutEffect, useEffect, useRef, useState } from "react";
import {
  CircleCheck,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  BookOpen,
  GalleryHorizontal,
  Pause,
  Play,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { WeeklyAd, AdItem } from "@/lib/weeklyAds";
import s from "./WeeklyAdViewer.module.css";

const modes = { Items: LayoutGrid, Pages: BookOpen, Guided: GalleryHorizontal };
type Mode = keyof typeof modes;
type Offer = AdItem & { page: number; index: number };
const formatDate = (date: string) =>
  new Date(date + "T12:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

function Details({ item }: { item: AdItem }) {
  return (
    <div className={s.details}>
      <small>{item.category}</small>
      <h3>{item.name}</h3>
      {item.price && <strong>{item.price}</strong>}
      {item.details && <p>{item.details}</p>}
    </div>
  );
}
function Photo({ item }: { item: AdItem }) {
  return (
    <div className={s.photo}>
      <Image src={item.src} alt="" fill unoptimized />
    </div>
  );
}
function Pager({
  label,
  current,
  count,
  change,
}: {
  label: string;
  current: number;
  count: number;
  change: (n: number) => void;
}) {
  return (
    <div className={s.pager}>
      {count > 1 && (
        <button
          aria-label={"Previous " + label}
          onClick={() => change((current + count - 1) % count)}
        >
          <ChevronLeft />
        </button>
      )}
      <span aria-live="polite">
        {current + 1} / {count}
      </span>
      {count > 1 && (
        <button
          aria-label={"Next " + label}
          onClick={() => change((current + 1) % count)}
        >
          <ChevronRight />
        </button>
      )}
    </div>
  );
}
function Features({
  items,
  open,
}: {
  items: Offer[];
  open: (i: Offer) => void;
}) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const count = items.length;
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) requestAnimationFrame(() => setPaused(true));
  }, []);
  useEffect(() => {
    if (paused || hover || count < 2) return;
    const timer = setInterval(() => setSlide((n) => (n + 1) % count), 7000);
    return () => clearInterval(timer);
  }, [paused, hover, count]);
  const current = items[slide];
  if (!current) return null;
  return (
    <section
      className={s.feature}
      aria-label="Featured specials"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) setPaused(true);
      }}
    >
      <div className={s.banner}>
        <div>
          <small>★ &nbsp; Featured special</small>
          <h2>{current.name}</h2>
          <strong>{current.price}</strong>
          <button className={s.viewItem} onClick={() => open(current)}>
            View item
          </button>
        </div>
        <Photo item={current} />
      </div>
      {count > 1 && (
        <div className={s.controls}>
          <Pager
            label="feature"
            current={slide}
            count={count}
            change={setSlide}
          />
          <button
            aria-label={paused ? "Play slideshow" : "Pause slideshow"}
            onClick={() => setPaused(!paused)}
          >
            <span>{paused ? <Play size={16} /> : <Pause size={16} />}</span>
          </button>
        </div>
      )}
    </section>
  );
}
function Cards({ items, open }: { items: Offer[]; open: (i: Offer) => void }) {
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const categories = Array.from(new Set(items.map((i) => i.category))).sort();
  const matches = items.filter((i) =>
    [i.category, i.name, i.price, i.details]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const filtered = matches.filter((i) => !category || category === i.category);
  return (
    <div className={s.catalog}>
      <aside>
        <label className={s.search}>
          <Search size={18} />
          <input
            type="search"
            aria-label="Search specials"
            placeholder="Search specials"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <h2>Categories</h2>
        <div className={s.categories}>
          {["", ...categories].map((c) => (
            <button
              key={c}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c || "All items"}
              <span>
                {matches.filter((i) => !c || i.category === c).length}
              </span>
            </button>
          ))}
        </div>
      </aside>
      <div>
        <p className="sr-only" role="status">
          {filtered.length} {filtered.length === 1 ? "result" : "results"}
        </p>
        <div className={s.grid}>
          {filtered.map((i) => (
            <button className={s.card} key={i.index} onClick={() => open(i)}>
              <Photo item={i} />
              <div className={s.details}>
                <small>{i.category}</small>
                <h3>{i.name}</h3>
                <strong>{i.price}</strong>
              </div>
            </button>
          ))}
        </div>
        {!filtered.length && (
          <p className="p-8 text-center">
            No specials match.{" "}
            <button
              className="underline"
              onClick={() => {
                setCategory("");
                setQuery("");
              }}
            >
              Clear filters
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

function Flyer({
  ad,
  page,
  change,
  items,
  open,
  highlight,
}: {
  ad: WeeklyAd;
  page: number;
  change: (n: number) => void;
  items: Offer[];
  open: (i: Offer) => void;
  highlight?: number;
}) {
  const [zoom, setZoom] = useState(false);
  const [hover, setHover] = useState<Offer>();
  const viewport = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const pane = viewport.current;
    const box = popup.current;
    if (!pane || !box || !hover) return;
    const place = () => {
      const center = (pane.scrollWidth * (hover.x + hover.width / 2)) / 100;
      const rightLimit = pane.scrollLeft + pane.clientWidth - box.offsetWidth;
      box.style.left =
        Math.max(
          pane.scrollLeft,
          Math.min(center - box.offsetWidth / 2, rightLimit),
        ) + "px";
    };
    place();
    pane.addEventListener("scroll", place);
    window.addEventListener("resize", place);
    return () => {
      pane.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [hover, zoom]);
  return (
    <section className={s.flyer}>
      <div className={s.tools}>
        <Pager
          label="page"
          current={page}
          count={ad.pages.length}
          change={(n) => {
            setHover(undefined);
            change(n);
          }}
        />
        <button onClick={() => setZoom(!zoom)}>
          {zoom ? <ZoomOut /> : <ZoomIn />} {zoom ? "Fit page" : "Zoom in"}
        </button>
      </div>
      <p className="mb-4 text-center">Hover or tap an item for details.</p>
      <div ref={viewport} className="overflow-auto" key={page}>
        <div
          className={s.paper}
          style={{ width: zoom ? "max(155%, 850px)" : "100%" }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setHover(undefined);
          }}
        >
          {/* Native dimensions keep the percentage map aligned with any uploaded aspect ratio. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ad.pages[page].src}
            alt={ad.title + " page " + (page + 1)}
          />
          {items
            .filter((i) => i.page === page)
            .map((i) => (
              <button
                key={i.index}
                className={s.region}
                data-selected={highlight === i.index}
                style={{
                  left: i.x + "%",
                  top: i.y + "%",
                  width: i.width + "%",
                  height: i.height + "%",
                }}
                aria-label={i.name}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(undefined)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(undefined)}
                onClick={() => {
                  setHover(undefined);
                  open(i);
                }}
              />
            ))}
          {hover && (
            <div
              ref={popup}
              className={s.popup}
              style={{
                top: hover.y + hover.height / 2 + "%",
                transform: "translateY(" + (-hover.y - hover.height / 2) + "%)",
              }}
            >
              <Details item={hover} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Ad({ ad }: { ad: WeeklyAd }) {
  const items = ad.pages
    .flatMap((p, page) => p.items.map((i) => ({ ...i, page })))
    .map((i, index) => ({ ...i, index }));
  const [mode, setMode] = useState<Mode>("Items");
  const [index, setIndex] = useState(0);
  const [page, setPage] = useState(0);
  const [highlight, setHighlight] = useState<number>();
  const [selected, setSelected] = useState<Offer>();
  const dialog = useRef<HTMLDialogElement>(null);
  const nav = useRef<HTMLElement>(null);
  const open = (i: Offer) => {
    setSelected(i);
    dialog.current?.showModal();
  };
  function go(next: Mode, i?: Offer) {
    if (i) {
      setIndex(i.index);
      setPage(i.page);
    }
    setHighlight(i?.index);
    dialog.current?.close();
    setMode(next);
    requestAnimationFrame(() => {
      nav.current?.scrollIntoView({ block: "start" });
      nav.current?.focus({ preventScroll: true });
    });
  }
  const current = items[index];
  return (
    <>
      {mode === "Items" && (
        <Features items={items.filter((i) => i.featured)} open={open} />
      )}
      <nav
        ref={nav}
        tabIndex={-1}
        aria-label="Specials view"
        className={s.modes}
      >
        {(Object.keys(modes) as Mode[]).map((m) => {
          const Icon = modes[m];
          return (
            <button key={m} aria-pressed={mode === m} onClick={() => go(m)}>
              <Icon size={18} />
              {m}
            </button>
          );
        })}
      </nav>
      {mode === "Items" && <Cards items={items} open={open} />}
      {mode === "Pages" && (
        <Flyer
          ad={ad}
          items={items}
          page={page}
          highlight={highlight}
          change={(n) => {
            setPage(n);
            setHighlight(undefined);
          }}
          open={open}
        />
      )}
      {mode === "Guided" && (
        <section className={s.guided} aria-label="Guided specials">
          <Photo item={current} />
          <div aria-live="polite">
            <Details item={current} />
            <button className={s.link} onClick={() => go("Pages", current)}>
              See on page {current.page + 1}
            </button>
            <Pager
              label="item"
              current={index}
              count={items.length}
              change={setIndex}
            />
          </div>
        </section>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="offer-name"
        className={s.modal}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        {selected && (
          <article>
            <h2 id="offer-name" className="sr-only">
              {selected.name}
            </h2>
            <button
              aria-label="Close details"
              className={s.close}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
            <Photo item={selected} />
            {ad.preview && <p className="px-5 pt-4 font-bold text-[#96331f]">Prices effective {formatDate(ad.start)} – {formatDate(ad.end)}</p>}
            <Details item={selected} />
            <div className={s.actions}>
              <button onClick={() => go("Pages", selected)}>
                See on page {selected.page + 1}
              </button>
              <button onClick={() => go("Guided", selected)}>
                Guided view
              </button>
            </div>
          </article>
        )}
      </dialog>
    </>
  );
}

export default function WeeklyAdViewer({
  ads,
  initialTab,
}: {
  ads: WeeklyAd[];
  initialTab?: string;
}) {
  const [kind, setKind] = useState(
    initialTab === "weekend" ? "weekend" : "weekly",
  );
  const ad = ads.find((a) => a.kind === kind) ?? ads[0];
  return (
    <div className={s.viewer}>
      <h1
        className={
          ads.length > 1
            ? "sr-only"
            : "mt-4 font-heading text-4xl font-bold uppercase"
        }
      >
        {ad.kind === "weekly" ? "Weekly" : "Weekend"} Specials
      </h1>
      {ads.length === 1 ? (
        <p className="mt-2 mb-6 font-semibold text-[#96331f]">
          {ad.preview && "Ad preview · Prices effective "}{formatDate(ad.start)} – {formatDate(ad.end)}
        </p>
      ) : (
        <div role="group" aria-label="Choose an ad" className={s.switcher}>
          {[...ads]
            .sort((a, b) => b.kind.localeCompare(a.kind))
            .map((option) => {
              const selected = ad.id === option.id;
              return (
                <button
                  key={option.id}
                  aria-pressed={selected}
                  onClick={() => setKind(option.kind)}
                >
                  <span className={s.cover}>
                    <Image src={option.pages[0].src} alt="" fill unoptimized />
                  </span>
                  <span>
                    <strong>
                      {option.kind === "weekly" ? "Weekly" : "Weekend"} Specials
                    </strong>
                    <span className={s.dates}>
                      {option.preview && "Prices effective "}{formatDate(option.start)} – {formatDate(option.end)}
                    </span>
                  </span>
                  {selected ? (
                    <CircleCheck aria-hidden />
                  ) : (
                    <ChevronRight aria-hidden />
                  )}
                </button>
              );
            })}
        </div>
      )}
      {kind !== ad.kind && initialTab === kind && (
        <p className="mb-4">
          No {kind} ad is active today. Showing the {ad.kind} ad.
        </p>
      )}
      <Ad key={ad.id} ad={ad} />
    </div>
  );
}
