import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ConsentMap from "./ConsentMap";
import { GET } from "../../app/api/privacy/gpc/route";

const { acceptedCategory } = vi.hoisted(() => ({ acceptedCategory: vi.fn<() => boolean>() }));
vi.mock("vanilla-cookieconsent", () => ({ acceptedCategory, showPreferences: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
  acceptedCategory.mockReset();
});

describe("Google Maps consent", () => {
  it("honors the request header on a private, uncached endpoint", async () => {
    const address = "https://www.bestmeatssandiego.com/api/privacy/gpc";
    const on = GET(new Request(address, { headers: { "Sec-GPC": "1" } }));
    expect(await on.json()).toBe(true);
    expect(on.headers.get("Vary")).toBe("Sec-GPC");
    expect(on.headers.get("Cache-Control")).toContain("no-store");
    expect(await GET(new Request(address)).json()).toBe(false);
  });

  it.each(["header", "browser"])("keeps a previously accepted map off with %s GPC", async (signal) => {
    acceptedCategory.mockReturnValue(true);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(signal === "header")));
    if (signal === "browser") {
      Object.defineProperty(navigator, "globalPrivacyControl", { configurable: true, value: true });
    }
    render(<ConsentMap query="San Diego" name="Iowa Meat Farms" />);
    expect((await screen.findByRole("status")).textContent).toContain("Global Privacy Control honored");
    expect(screen.queryByTitle(/Iowa Meat Farms/)).toBeNull();
  });

  it("loads the map only after consent and a confirmed negative signal", async () => {
    acceptedCategory.mockReturnValue(false);
    const fetchSignal = vi.fn(() => Promise.resolve(Response.json(false)));
    vi.stubGlobal("fetch", fetchSignal);
    render(<ConsentMap query="San Diego" name="Iowa Meat Farms" />);
    expect(screen.queryByTitle(/Iowa Meat Farms/)).toBeNull();
    await waitFor(() => expect(fetchSignal).toHaveBeenCalled());

    acceptedCategory.mockReturnValue(true);
    window.dispatchEvent(new Event("cc:onChange"));
    expect(await screen.findByTitle(/Iowa Meat Farms/)).toBeTruthy();
  });

  it("keeps the map off if the header signal cannot be confirmed", async () => {
    acceptedCategory.mockReturnValue(true);
    const fetchSignal = vi.fn().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchSignal);
    render(<ConsentMap query="San Diego" name="Iowa Meat Farms" />);
    await waitFor(() => expect(fetchSignal).toHaveBeenCalled());
    expect(screen.queryByTitle(/Iowa Meat Farms/)).toBeNull();
  });
});
