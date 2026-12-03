import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import HamReservationsClient from "./HamReservationsClient";
import type { HamReservationProduct, HamReservationVariation } from "@/services/hamReservations";

vi.mock("next/navigation", () => ({ usePathname: () => "/ham-reservations", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/useReservationOrdering", () => ({ useReservationOrdering: () => ({ isOpen: true, message: null }) }));

function variation(id: number, attributes: HamReservationVariation["attributes"], stockQuantity = 10): HamReservationVariation {
  return { id, attributes, stockQuantity, stockManaged: true, usesParentStock: false, inStock: true };
}

function openPicker() {
  fireEvent.click(screen.getAllByRole("button", { name: "Add A Ham" })[0]);
  return within(screen.getByRole("dialog"));
}

it("requires an explicit ham type, size, and variation each time the picker opens", () => {
  const type = { attribute: "pa_type-of-ham", name: "Type of ham", value: "Kruse Ham" };
  const preparation = { attribute: "preparation", name: "Preparation", value: "Whole" };
  const products: HamReservationProduct[] = [{
    id: 1,
    name: "8–10 lb",
    variations: [
      variation(11, [type, preparation]),
      variation(12, [type, { ...preparation, value: "Sliced" }], 0),
    ],
  }];
  render(<HamReservationsClient products={products} />);
  const picker = openPicker();
  const add = picker.getByRole("button", { name: "Add Ham" });
  expect(picker.getByRole("radio", { name: "8–10 lb" })).toBeDisabled();
  expect(add).toBeDisabled();
  fireEvent.click(picker.getByRole("radio", { name: "Kruse Ham" }));
  fireEvent.click(picker.getByRole("radio", { name: "8–10 lb" }));
  expect(picker.getByRole("radio", { name: "Whole" })).not.toBeChecked();
  expect(picker.getByRole("radio", { name: "Sliced Unavailable" })).toBeDisabled();
  expect(add).toBeDisabled();
  fireEvent.click(picker.getByRole("radio", { name: "Whole" }));
  expect(add).toBeEnabled();
  fireEvent.click(add);
  expect(screen.getByText("8–10 lb")).toBeInTheDocument();
  expect(openPicker().getByRole("radio", { name: "Kruse Ham" })).not.toBeChecked();
});

it("uses product tiles when ham type is represented by the product itself", () => {
  const products: HamReservationProduct[] = [{
    id: 1,
    name: "Double Smoked Ham",
    variations: [variation(11, [{ attribute: "size", name: "Size", value: "Half Ham" }])],
  }];
  render(<HamReservationsClient products={products} />);
  const picker = openPicker();
  const add = picker.getByRole("button", { name: "Add Ham" });
  fireEvent.click(picker.getByRole("radio", { name: "Double Smoked Ham" }));
  expect(add).toBeDisabled();
  fireEvent.click(picker.getByRole("radio", { name: "Half Ham" }));
  expect(add).toBeEnabled();
});
