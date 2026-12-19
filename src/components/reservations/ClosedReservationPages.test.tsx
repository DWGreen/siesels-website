import HamClient from "@/components/ham-reservations/HamReservationsClient";
import RoastClient from "@/components/roast-reservations/RoastReservationsClient";
import TurkeyClient from "@/components/turkey-reservations/TurkeyReservationsClient";
import BreastClient from "@/components/turkey-breast-reservations/TurkeyBreastReservationsClient";
import { beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import TurkeyPage from "@/app/turkey-reservations/page";
import BreastPage from "@/app/turkey-breast-reservations/page";
import HamPage from "@/app/ham-reservations/page";
import RoastPage from "@/app/roast-reservations/page";

const mocks = vi.hoisted(() => ({ schedule: vi.fn(), turkey: vi.fn(), ham: vi.fn(), roast: vi.fn() }));
vi.mock("@/lib/reservationSchedule", () => ({
  loadReservationSchedule: mocks.schedule,
  loadReservationSchedules: async () => undefined,
}));
vi.mock("@/config/reservationAvailability", async original => ({
  ...await original<typeof import("@/config/reservationAvailability")>(),
  publicHolidayOrderingClosed: true,
}));
vi.mock("@/services/turkeyReservations", () => ({ getTurkeyReservationProducts: mocks.turkey }));
vi.mock("@/services/hamReservations", () => ({ getHamReservationProducts: mocks.ham }));
vi.mock("@/services/roastReservations", () => ({ getRoastReservationProducts: mocks.roast }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));
beforeEach(() => {
  cleanup(); vi.clearAllMocks();
  for (const loader of [mocks.turkey, mocks.ham, mocks.roast]) loader.mockResolvedValue([{ stockQuantity: 0, inStock: false }]);
});
it.each([TurkeyPage, BreastPage, HamPage, RoastPage])("replaces a public reservation form with the closure and store phone links", async Page => {
  render(await Page({ searchParams: Promise.resolve({ store: "siesels-meats" }) }));
  expect(screen.getByText(/Online orders for holiday meats are now closed/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "(619) 275-1234" })).toHaveAttribute("href", "tel:+16192751234");
  expect(screen.getByRole("link", { name: "(619) 281-5766" })).toHaveAttribute("href", "tel:+16192815766");
  expect(mocks.turkey).not.toHaveBeenCalled(); expect(mocks.ham).not.toHaveBeenCalled(); expect(mocks.roast).not.toHaveBeenCalled();
});
it.each([TurkeyPage, BreastPage, HamPage, RoastPage])("shows store contacts before store selection when a WordPress window expires", async Page => {
  mocks.schedule.mockResolvedValueOnce({
    enabled: true, ordering: { startDate: null, endDate: "2020-12-18", endTime: "16:00" },
    pickup: { startDate: null, endDate: null },
  });
  render(await Page({ searchParams: Promise.resolve({}) }));
  expect(screen.getByText(/Online Ordering Is Closed. Please call your preferred store/)).toBeInTheDocument();
  expect(screen.getAllByRole("link")).toHaveLength(2);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getAllByRole("region", { name: /pricing/ }).length).toBeGreaterThan(0);
  expect(screen.getByRole("article")).toBeInTheDocument();
  expect(document.querySelector("form")).toBeNull();
});

it("removes the store dialog and ordering form at the Pacific cutoff without a reload", async () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date("2026-12-18T23:59:59Z"));
    mocks.schedule.mockResolvedValueOnce({
      enabled: true,
      ordering: { startDate: null, endDate: "2026-12-18", endTime: "16:00" },
      pickup: { startDate: null, endDate: null },
    });
    render(await RoastPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/Closes Dec 18 at 4:00 PM PT/)).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector("form")).toBeNull();
    expect(screen.getByText("Call For Availability")).toBeInTheDocument();
    expect(screen.getByText("Easy Carve Standing Rib Roast")).toBeInTheDocument();
  } finally {
    cleanup();
    vi.useRealTimers();
  }
});

it.each([HamClient, RoastClient, TurkeyClient, BreastClient])("keeps staff forms available with no public pickup limit", Client => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date("2026-12-19T00:01:00Z"));
    const expired = { startDate: "2026-11-01", endDate: "2026-11-20" };
    const { container } = render(<Client staff awaitingStore products={[]} schedule={{ enabled: false, ordering: expired, pickup: expired }} />);
    expect(screen.getByText(/Staff .*reservations/)).toBeInTheDocument();
    const pickup = container.querySelector('input[type="date"]');
    expect(pickup).toHaveAttribute("min", "2026-12-18");
    expect(pickup).not.toHaveAttribute("max");
  } finally {
    cleanup();
    vi.useRealTimers();
  }
});
