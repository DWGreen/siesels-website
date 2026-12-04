import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import RoastReservationsClient from "./RoastReservationsClient";
import type { RoastReservationProduct } from "@/services/roastReservations";

vi.mock("next/navigation", () => ({ usePathname: () => "/turkey-reservations", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/useReservationOrdering", () => ({ useReservationOrdering: () => ({ isOpen: true, message: null }) }));

const products: RoastReservationProduct[] = [{
  id: 10,
  name: "Rib Roast",
  variations: [
    { id: 11, grade: "USDA Choice", seasoning: "Plain" },
    { id: 12, grade: "USDA Prime", seasoning: "Seasoned" },
    { id: 13, grade: "USDA Prime", seasoning: "Plain" },
  ].map(variation => ({ ...variation, attributeName: "Grade", stockManaged: true, stockQuantity: 10, inStock: true })) as RoastReservationProduct["variations"],
}];

function openPicker() {
  fireEvent.click(screen.getAllByRole("button", { name: "Add A Standing Rib Roast" })[0]);
  return within(screen.getByRole("dialog"));
}

describe("roast picker", () => {
  it("requires explicit size, carving, grade, and seasoning choices on every open", () => {
    render(<RoastReservationsClient products={products} />);
    const dialog = openPicker();
    const add = dialog.getByRole("button", { name: "Add Roast" });
    expect(dialog.getAllByRole("radio").every(radio => !(radio as HTMLInputElement).checked)).toBe(true);
    const carvingGroup = dialog.getByRole("group", { name: "Carving style Required" });
    expect(carvingGroup).toHaveAccessibleDescription(/carefully separate the ribs/);
    const carvingChoices = within(carvingGroup);
    expect(carvingChoices.getAllByRole("radio")).toEqual([
      carvingChoices.getByRole("radio", { name: "Easy Carve" }),
      carvingChoices.getByRole("radio", { name: "Non-Easy Carve" }),
    ]);
    expect(add).toBeDisabled();

    for (const label of ["Rib Roast", "Non-Easy Carve", "USDA Prime"]) {
      fireEvent.click(dialog.getByRole("radio", { name: label }));
      expect(add).toBeDisabled();
    }
    fireEvent.click(dialog.getByRole("radio", { name: "Seasoned" }));
    expect(add).toBeEnabled();
    fireEvent.click(add);
    expect(screen.getByText("USDA Prime / Seasoned / Non-Easy Carve")).toBeInTheDocument();

    const reopened = openPicker();
    expect(reopened.getAllByRole("radio").every(radio => !(radio as HTMLInputElement).checked)).toBe(true);
    expect(reopened.getByRole("button", { name: "Add Roast" })).toBeDisabled();
  });

  it("sorts size tiles by bone count and adds Easy Carve as a separate selection", () => {
    const sizes = [2, 7, 4].map(bones => ({
      ...products[0],
      id: bones,
      name: `${bones} Bone Standing Rib Roast`,
      variations: products[0].variations.map(variation => ({ ...variation, id: bones * 100 + variation.id })),
    }));
    render(<RoastReservationsClient products={sizes} />);
    const dialog = openPicker();
    const sizeGroup = within(dialog.getByRole("group", { name: "Size Required" }));
    expect(sizeGroup.getAllByRole("radio")).toEqual(
      ["7 Bone", "4 Bone", "2 Bone"].map(name => sizeGroup.getByRole("radio", { name })),
    );

    for (const carving of ["Easy Carve", "Non-Easy Carve"]) {
      const picker = within(screen.getByRole("dialog"));
      for (const label of ["4 Bone", carving, "USDA Choice", "Plain"]) {
        fireEvent.click(picker.getByRole("radio", { name: label }));
      }
      fireEvent.click(picker.getByRole("button", { name: "Add Roast" }));
      expect(screen.getByText(`USDA Choice / Plain / ${carving}`)).toBeInTheDocument();
      if (carving === "Easy Carve") openPicker();
    }
  });

  it("disables an out-of-stock carving style and handles a roast without seasoning options", () => {
    const roast = {
      ...products[0],
      variations: [
        { ...products[0].variations[0], seasoning: null, easyCarve: true },
        { ...products[0].variations[1], seasoning: null, easyCarve: false, stockQuantity: 0 },
      ],
    };
    render(<RoastReservationsClient products={[roast]} />);
    const dialog = openPicker();
    fireEvent.click(dialog.getByRole("radio", { name: "Rib Roast" }));
    expect(dialog.getByRole("radio", { name: "Non-Easy Carve Unavailable" })).toBeDisabled();
    fireEvent.click(dialog.getByRole("radio", { name: "Easy Carve" }));
    fireEvent.click(dialog.getByRole("radio", { name: "USDA Choice" }));
    expect(dialog.queryByRole("group", { name: /Seasoning/ })).not.toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Add Roast" }));
    expect(screen.getByText("USDA Choice / Easy Carve")).toBeInTheDocument();
  });
});
