import { beforeEach, expect, it, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import StaffPage from "./page";
import PublicPage from "@/app/turkey-reservations/page";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), products: vi.fn() }));
vi.mock("@/config/reservationAvailability", async original => ({
  ...await original<typeof import("@/config/reservationAvailability")>(),
  publicHolidayOrderingClosed: true,
}));
vi.mock("@/lib/staffTurkeyAuth", () => ({ isStaffTurkeyAuthenticated: mocks.auth, getStaffTurkeyPassword: () => "test-configured" }));
vi.mock("@/services/turkeyReservations", () => ({ getTurkeyReservationProducts: mocks.products }));
vi.mock("@/app/turkey-reservations/layout", () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("@/components/reservations/ReservationStoreDialog", () => ({ default: () => <p>Choose store</p> }));
vi.mock("@/components/turkey-reservations/TurkeyReservationsClient", () => ({ default: ({ staff, products }: { staff?: boolean; products: unknown[] }) => <p>{staff ? "Staff form" : "Public form"}: {products.length}</p> }));

beforeEach(() => { cleanup(); vi.clearAllMocks(); mocks.auth.mockResolvedValue(false); mocks.products.mockResolvedValue([{ id: 1 }]); });
it("requires a password before loading staff inventory", async () => {
  render(await StaffPage({ searchParams: Promise.resolve({}) }));
  expect(screen.getByLabelText("Staff password")).toHaveAttribute("type", "password");
  expect(mocks.products).not.toHaveBeenCalled();
  expect(screen.queryByText("Choose store")).toBeNull();
});
it("loads the same turkey form and store products after authenticating", async () => {
  mocks.auth.mockResolvedValue(true);
  render(await StaffPage({ searchParams: Promise.resolve({ store: "iowa-meat-farms" }) }));
  expect(mocks.products).toHaveBeenCalledWith("turkey", "iowa-meat-farms");
  expect(screen.getByText("Staff form: 1")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
});
it("does not fetch public inventory while sold out", async () => {
  render(await PublicPage({ searchParams: Promise.resolve({ store: "siesels-meats" }) }));
  expect(mocks.products).not.toHaveBeenCalled();
  expect(screen.getByText(/Online orders for holiday meats are now closed/)).toBeInTheDocument();
  expect(screen.queryByText("Choose store")).toBeNull();
});
