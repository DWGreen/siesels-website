import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ReservationNavigation from "./ReservationNavigation";
import { StaffReservationProvider } from "./StaffReservationContext";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("keeps staff navigation inside authenticated ordering pages and preserves pickup store", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  render(<StaffReservationProvider storeId="iowa-meat-farms"><ReservationNavigation current="ham" /></StaffReservationProvider>);
  expect(screen.getByRole("navigation", { name: "Staff holiday meats" })).toBeInTheDocument();
  expect(screen.getAllByRole("link")).toHaveLength(4);
  expect(screen.getByRole("link", { name: "Turkey" })).toHaveAttribute("href", "/staff/turkey-reservations?store=iowa-meat-farms");
  expect(screen.getByRole("link", { name: "Ham" })).toHaveAttribute("aria-current", "page");
  expect(screen.queryByRole("link", { name: "Turducken" })).toBeNull();
});

it("shows a scroll cue when links overflow and starts at the left edge", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(900);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(375);
  render(<ReservationNavigation current="turducken" />);
  expect(screen.queryByText("Swipe or scroll to explore")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Scroll holiday reservation links horizontally").scrollLeft).toBe(0);
  expect(screen.getByRole("link", { name: "Turducken" })).toHaveAttribute("aria-current", "page");
  expect(screen.getAllByRole("link")).toHaveLength(3);
  expect(screen.queryByRole("link", { name: "Turkey" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Turkey Breast" })).not.toBeInTheDocument();
  expect(screen.getByLabelText("Drag left")).toBeInTheDocument();
  expect(screen.queryByLabelText("Drag right")).not.toBeInTheDocument();
  const scroller = screen.getByLabelText("Scroll holiday reservation links horizontally");
  scroller.scrollLeft = 200;
  fireEvent.scroll(scroller);
  expect(screen.getByLabelText("Drag right")).toBeInTheDocument();
  expect(screen.getByLabelText("Drag left")).toBeInTheDocument();
  scroller.scrollLeft = 525;
  fireEvent.scroll(scroller);
  expect(screen.getByLabelText("Drag right")).toBeInTheDocument();
  expect(screen.queryByLabelText("Drag left")).not.toBeInTheDocument();
});

it("hides the scroll cue when all links fit", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(900);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1200);
  render(<ReservationNavigation current="turkey" />);
  expect(screen.queryByText("Swipe or scroll to explore")).not.toBeInTheDocument();
});

it("reveals the selected page when it is outside the visible menu", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(900);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(375);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return { left: this.getAttribute("aria-current") === "page" ? 700 : 0,
      right: this.getAttribute("aria-current") === "page" ? 900 : 375 } as DOMRect;
  });
  render(<ReservationNavigation current="turducken" />);
  expect(screen.getByLabelText("Scroll holiday reservation links horizontally").scrollLeft).toBe(525);
  expect(screen.getByLabelText("Drag right")).toBeInTheDocument();
  expect(screen.queryByLabelText("Drag left")).not.toBeInTheDocument();
});
