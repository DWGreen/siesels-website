export type AdItem = {
  name: string;
  price: string;
  details: string;
  category: string;
  featured: boolean;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type WeeklyAd = {
  id: number;
  kind: "weekly" | "weekend";
  title: string;
  displayStart?: string;
  preview?: boolean;
  start: string;
  end: string;
  pages: { src: string; items: AdItem[] }[];
};

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const imageUrl = (src: string) =>
  typeof src === "string" && /^https?:\/\//i.test(src);

function validAd(ad: WeeklyAd, date: string) {
  return (
    Number.isInteger(ad.id) &&
    ["weekly", "weekend"].includes(ad.kind) &&
    typeof ad.title === "string" &&
    datePattern.test(ad.start) &&
    datePattern.test(ad.end) &&
    ad.start <= ad.end &&
    datePattern.test(ad.displayStart ?? ad.start) &&
    (ad.displayStart ?? ad.start) <= date &&
    date <= ad.end &&
    Array.isArray(ad.pages) &&
    ad.pages.length &&
    ad.pages.every(
      (page) =>
        imageUrl(page.src) &&
        Array.isArray(page.items) &&
        page.items.length &&
        page.items.every(
          (i: AdItem) =>
            imageUrl(i.src) &&
            typeof i.featured === "boolean" &&
            [i.name, i.category, i.price, i.details].every(
              (v) => typeof v === "string",
            ) &&
            [i.x, i.y, i.width, i.height].every(Number.isFinite) &&
            i.x >= 0 &&
            i.y >= 0 &&
            i.width > 0 &&
            i.height > 0 &&
            i.x + i.width <= 100.001 &&
            i.y + i.height <= 100.001,
        ),
    )
  );
}

// Undefined indicates the backend predates Weekly Ad. Never revive static offers on an empty schedule.
export async function loadWeeklyAds(
  preview?: string,
): Promise<WeeklyAd[] | null | undefined> {
  const origin = process.env.WP_API_URL ?? process.env.NEXT_PUBLIC_WP_URL;
  if (!origin) return undefined;
  try {
    const url = new URL(
      origin.replace(/\/$/, "") + "/wp-json/siesels/v1/weekly-ads",
    );
    if (
      process.env.NODE_ENV === "development" &&
      preview &&
      datePattern.test(preview)
    )
      url.searchParams.set("date", preview);
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) return undefined;
    if (!response.ok) return null;
    const { date, ads } = await response.json();
    if (
      !datePattern.test(date) ||
      !Array.isArray(ads) ||
      !ads.every((ad) => validAd(ad, date))
    )
      return null;
    return ads.map((ad: WeeklyAd) => ({ ...ad, preview: date < ad.start }));
  } catch {
    return null;
  }
}
