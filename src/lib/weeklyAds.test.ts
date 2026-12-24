import { afterEach, describe, expect, it, vi } from "vitest";
import { loadWeeklyAds } from "./weeklyAds";

const src = "https://example.org/ad.jpg";
const item = {
  name: "Roast",
  price: "$10",
  category: "Beef",
  details: "",
  featured: true,
  src,
  x: 50,
  y: 0,
  width: 50,
  height: 100,
};
const ad = {
  id: 1,
  title: "Specials",
  kind: "weekly",
  start: "2026-12-01",
  end: "2026-12-24",
  pages: [{ src, items: [item] }],
};
function respond(ads: unknown, status = 200) {
  vi.stubEnv("WP_API_URL", "https://example.org/");
  const fetch = vi
    .fn()
    .mockResolvedValue(Response.json({ date: ad.end, ads }, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("Weekly Ad API", () => {
  it("includes the last day and ignores preview parameters outside development", async () => {
    const fetch = respond([ad]);
    expect(await loadWeeklyAds("2027-01-01")).toEqual([{ ...ad, preview: false }]);
    expect(fetch.mock.calls[0][0].href).toBe(
      "https://example.org/wp-json/siesels/v1/weekly-ads",
    );
  });
  it("shows early ads only from the display date and preserves the pricing window", async () => {
    const early = { ...ad, displayStart: ad.end, start: "2026-12-26", end: "2027-01-07" };
    respond([early]);
    expect(await loadWeeklyAds()).toEqual([{ ...early, preview: true }]);
    respond([{ ...early, displayStart: "2026-12-25" }]);
    expect(await loadWeeklyAds()).toBeNull();
    respond([{ ...early, displayStart: undefined }]);
    expect(await loadWeeklyAds()).toBeNull();
  });
  it("allows local date previews", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const fetch = respond([]);
    expect(await loadWeeklyAds("2026-12-26")).toEqual([]);
    expect(fetch.mock.calls[0][0].search).toBe("?date=2026-12-26");
  });
  it("distinguishes a missing plugin from an outage", async () => {
    respond([], 404);
    expect(await loadWeeklyAds()).toBeUndefined();
    respond([], 500);
    expect(await loadWeeklyAds()).toBeNull();
  });
  it("rejects expired offers and invalid regions", async () => {
    respond([{ ...ad, end: "2026-12-23" }]);
    expect(await loadWeeklyAds()).toBeNull();
    respond([{ ...ad, pages: [{ src, items: [{ ...item, width: 51 }] }] }]);
    expect(await loadWeeklyAds()).toBeNull();
  });
});
