import { beforeEach, expect, it, vi } from "vitest";
import { staffReservationPickupWindow } from "@/data/storeLocations";
import { createHamReservationHandler } from "./hamReservationHandler";
import { createRoastReservationHandler } from "./roastReservationHandler";
import { createTurkeyReservationHandler } from "./turkeyReservationHandler";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), schedule: vi.fn(), call: vi.fn(), get: vi.fn(), hamProducts: vi.fn(), validateHam: vi.fn(), validateTurkey: vi.fn(), pickup: vi.fn() }));
vi.mock("@/config/reservationAvailability", async original => ({
  ...await original<typeof import("@/config/reservationAvailability")>(),
  publicHolidayOrderingClosed: true,
}));
vi.mock("@/lib/reservationSchedule", () => ({ loadReservationSchedule: mocks.schedule }));
vi.mock("@/lib/staffAuth", () => ({ getStaffSession: mocks.auth, isSameOriginRequest: (r: Request) => r.headers.get("origin") === new URL(r.url).origin }));
vi.mock("@/lib/storeApiSession", () => ({ readStoreApiSession: async () => ({}), writeStoreApiSession: (r: unknown) => r }));
vi.mock("@/lib/wooCommerceStoreApi", () => ({ callStoreApi: mocks.call, StoreApiError: class extends Error {} }));
vi.mock("@/lib/woocommerce", () => ({ getWooCommerceApi: () => ({ get: mocks.get }) }));
vi.mock("@/services/hamReservations", () => ({ getHamReservationProducts: mocks.hamProducts, validateHamReservationLines: mocks.validateHam }));
vi.mock("@/services/turkeyReservations", () => ({ validateTurkeyReservationLines: mocks.validateTurkey }));
vi.mock("@/services/roastReservations", () => ({ getGrade: () => "USDA Prime", getRoastSeasoning: () => null, getRoastEasyCarve: () => null }));
vi.mock("@/utils/reservationOrdering", async original => ({ ...await original<typeof import("@/utils/reservationOrdering")>(), isReservationPickupDateAllowed: mocks.pickup }));

beforeEach(() => {
  vi.clearAllMocks(); mocks.schedule.mockResolvedValue(undefined); mocks.auth.mockResolvedValue(false); mocks.pickup.mockReturnValue(true);
  mocks.call.mockResolvedValue({ session: {}, data: { order_id: 123, order_key: "test-order" } });
  mocks.validateHam.mockReturnValue(null); mocks.validateTurkey.mockResolvedValue(null);
  mocks.hamProducts.mockResolvedValue([{ id: 191, variations: [{ id: 2, inStock: false, stockManaged: true, stockQuantity: 20 }] }]);
  mocks.get.mockResolvedValue({ data: { id: 191, name: "Roast - Siesel's", status: "publish", type: "variable", categories: [{ id: 41 }], manage_stock: true, stock_quantity: 20, stock_status: "instock" } });
});
const types = ["turkey", "turkey-breast", "ham", "roast"] as const;
const factory = (type: typeof types[number], staff: boolean) => type === "ham" ? createHamReservationHandler({ staff }) : type === "roast" ? createRoastReservationHandler({ staff }) : createTurkeyReservationHandler(type, { staff });
const request = () => new Request("https://example.test/api/reservations", { method: "POST", headers: { origin: "https://example.test" }, body: JSON.stringify({
  staff: true, pickupDate: "2026-11-23", storeLocationId: "siesels-meats", customer: { firstName: "Staff", lastName: "Customer", phone: "6195551234" },
  items: [{ productId: 191, variationId: 2, quantity: 1, grade: "USDA Prime" }],
}) });
it.each(types)("rejects public %s submissions including forged staff flags", async type => {
  expect((await factory(type, false)(request())).status).toBe(403);
  expect(mocks.call).not.toHaveBeenCalled(); expect(mocks.get).not.toHaveBeenCalled();
});
it.each(types)("protects the %s staff endpoint", async type => {
  expect((await factory(type, true)(request())).status).toBe(401);
  expect(mocks.call).not.toHaveBeenCalled();
});
it.each(types)("allows authenticated %s staff checkout during public closure", async type => {
  mocks.auth.mockResolvedValue({ token: "verified-staff-token" });
  expect((await factory(type, true)(request())).status).toBe(200);
  expect(mocks.call).toHaveBeenCalledWith("/checkout/reservation", expect.objectContaining({
    headers: { "X-Siesels-Staff-Session": "verified-staff-token" },
  }));
  expect(mocks.pickup).toHaveBeenCalledWith(type, "2026-11-23", undefined, staffReservationPickupWindow);
  expect(mocks.call.mock.calls.length).toBeGreaterThan(0);
  if (type === "ham") expect(mocks.validateHam.mock.calls[0][0][0].variations[0]).toMatchObject({ inStock: false, stockQuantity: 20 });
  if (type === "turkey" || type === "turkey-breast") expect(mocks.validateTurkey.mock.calls[0]).toHaveLength(3);
});
it.each(types)("retains pickup-date validation for %s staff", async type => {
  mocks.auth.mockResolvedValue({ token: "verified-staff-token" }); mocks.pickup.mockReturnValue(false);
  expect((await factory(type, true)(request())).status).toBe(400);
  expect(mocks.call).not.toHaveBeenCalled();
});

it.each(types)("retains normal %s stock validation for staff", async type => {
  mocks.auth.mockResolvedValue({ token: "verified-staff-token" });
  mocks.validateTurkey.mockResolvedValue("Not enough stock"); mocks.validateHam.mockReturnValue("Not enough stock");
  mocks.get.mockResolvedValue({ data: { id: 191, name: "Roast - Siesel's", status: "publish", type: "variable", categories: [{ id: 41 }], manage_stock: true, stock_quantity: 0, stock_status: "outofstock" } });
  expect((await factory(type, true)(request())).status).toBe(400);
  expect(mocks.call).not.toHaveBeenCalled();
});

it.each(types)("blocks only public %s checkout when the saved schedule is disabled", async type => {
  mocks.auth.mockResolvedValue({ token: "verified-staff-token" });
  mocks.schedule.mockResolvedValue({
    enabled: false,
    ordering: { startDate: null, endDate: null },
    pickup: { startDate: null, endDate: null },
  });
  expect((await factory(type, false)(request())).status).toBe(403);
  expect(mocks.call).not.toHaveBeenCalled();
  expect((await factory(type, true)(request())).status).toBe(200);
  expect(mocks.schedule).toHaveBeenCalledTimes(1);
  expect(mocks.pickup).toHaveBeenCalledWith(type, "2026-11-23", undefined, staffReservationPickupWindow);
});

it.each(types)("uses the configured %s pickup bounds in checkout", async type => {
  const pickup = { startDate: "2026-11-23", endDate: "2026-11-25" };
  mocks.schedule.mockResolvedValue({ enabled: true, ordering: { startDate: null, endDate: null }, pickup });
  mocks.auth.mockResolvedValue({ token: "verified-staff-token" });
  for (const staff of [false, true]) {
    expect((await factory(type, staff)(request())).status).toBe(200);
  }
  expect(mocks.pickup).toHaveBeenCalledTimes(2);
  expect(mocks.pickup).toHaveBeenNthCalledWith(1, type, "2026-11-23", undefined, pickup);
  expect(mocks.pickup).toHaveBeenNthCalledWith(2, type, "2026-11-23", undefined, staffReservationPickupWindow);
});

it.each(types)("ignores expired public ordering and pickup windows only for authenticated %s staff", async type => {
  mocks.auth.mockResolvedValue({ token: "verified-staff-token" });
  const expired = { startDate: "2020-01-01", endDate: "2020-01-02" };
  mocks.schedule.mockResolvedValue({ enabled: true, ordering: expired, pickup: expired });
  expect((await factory(type, false)(request())).status).toBe(403);
  mocks.schedule.mockRejectedValue(new Error("Public schedule unavailable"));
  expect((await factory(type, true)(request())).status).toBe(200);
  expect(mocks.schedule).toHaveBeenCalledTimes(1);
  expect(mocks.pickup).toHaveBeenCalledWith(type, "2026-11-23", undefined, staffReservationPickupWindow);
});
