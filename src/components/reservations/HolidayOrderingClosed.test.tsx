import { beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import HolidayPage from "@/app/holiday-meats/page";
import TurkeyPage from "@/app/turkey-reservations/page";
import BreastPage from "@/app/turkey-breast-reservations/page";
import HamPage from "@/app/ham-reservations/page";
import RoastPage from "@/app/roast-reservations/page";
import StaffPage from "./StaffReservationPage";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), turkey: vi.fn(), ham: vi.fn(), roast: vi.fn() }));
vi.mock("@/config/reservationAvailability", async original => ({
  ...await original<typeof import("@/config/reservationAvailability")>(),
  publicHolidayOrderingClosed: true,
}));
vi.mock("@/lib/staffTurkeyAuth", () => ({ isStaffTurkeyAuthenticated: mocks.auth, getStaffTurkeyPassword: () => "configured" }));
vi.mock("@/services/turkeyReservations", () => ({ getTurkeyReservationProducts: mocks.turkey }));
vi.mock("@/services/hamReservations", () => ({ getHamReservationProducts: mocks.ham }));
vi.mock("@/services/roastReservations", () => ({ getRoastReservationProducts: mocks.roast }));
vi.mock("@/components/layout/Header", () => ({ default: () => null }));
vi.mock("@/components/layout/Footer", () => ({ default: () => null }));
vi.mock("@/components/sections/InteriorHero", () => ({ default: () => null }));
vi.mock("@/app/turkey-reservations/layout", () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/app/turkey-breast-reservations/layout", () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/app/ham-reservations/layout", () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/app/roast-reservations/layout", () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/components/turkey-reservations/TurkeyReservationsClient", () => ({ default: ({ products }: { products: { stockQuantity: number }[] }) => <p>Recorded stock: {products[0]?.stockQuantity}</p> }));
vi.mock("@/components/turkey-breast-reservations/TurkeyBreastReservationsClient", () => ({ default: ({ products }: { products: { stockQuantity: number }[] }) => <p>Recorded stock: {products[0]?.stockQuantity}</p> }));
vi.mock("@/components/ham-reservations/HamReservationsClient", () => ({ default: ({ products }: { products: { stockQuantity: number }[] }) => <p>Recorded stock: {products[0]?.stockQuantity}</p> }));
vi.mock("@/components/roast-reservations/RoastReservationsClient", () => ({ default: ({ products }: { products: { stockQuantity: number }[] }) => <p>Recorded stock: {products[0]?.stockQuantity}</p> }));
beforeEach(() => {
  cleanup(); vi.clearAllMocks(); mocks.auth.mockResolvedValue(false);
  for (const loader of [mocks.turkey, mocks.ham, mocks.roast]) loader.mockResolvedValue([{ stockQuantity: 0, inStock: false }]);
});
it.each([TurkeyPage, BreastPage, HamPage, RoastPage])("replaces a public reservation form with the closure and store phone links", async Page => {
  render(await Page({ searchParams: Promise.resolve({ store: "siesels-meats" }) }));
  expect(screen.getByText(/Online orders for holiday meats are now closed/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "(619) 275-1234" })).toHaveAttribute("href", "tel:+16192751234");
  expect(screen.getByRole("link", { name: "(619) 281-5766" })).toHaveAttribute("href", "tel:+16192815766");
  expect(mocks.turkey).not.toHaveBeenCalled(); expect(mocks.ham).not.toHaveBeenCalled(); expect(mocks.roast).not.toHaveBeenCalled();
});
it("shows availability for ham and roast and keeps turducken call-to-order", async () => {
  const { container } = render(await HolidayPage());
  const cards = container.querySelectorAll("ul li"); expect(cards).toHaveLength(3);
  expect(screen.getAllByText(/Call For Availability >/)).toHaveLength(2);
  expect(screen.getByRole("link", { name: /Turducken.*Call to Order/ })).toHaveAttribute("href", "/turducken");
  expect(screen.queryByText("Sold Out")).toBeNull(); expect(screen.queryByText("Reserve Now")).toBeNull();
  expect(screen.getByText(/4131 Ashton Street/)).toBeInTheDocument();
});
it.each(["turkey", "turkey-breast", "ham", "roast"] as const)("requires authentication before loading %s staff products", async type => {
  render(await StaffPage({ type, searchParams: Promise.resolve({ store: "siesels-meats" }) }));
  expect(screen.getByLabelText("Staff password")).toHaveAttribute("type", "password");
  expect(mocks.turkey).not.toHaveBeenCalled(); expect(mocks.ham).not.toHaveBeenCalled(); expect(mocks.roast).not.toHaveBeenCalled();
});
it.each(["turkey", "turkey-breast", "ham", "roast"] as const)("preserves recorded inventory on the authenticated %s page", async type => {
  mocks.auth.mockResolvedValue(true);
  render(await StaffPage({ type, searchParams: Promise.resolve({ store: "siesels-meats" }) }));
  expect(screen.getByText("Recorded stock: 0")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
});
