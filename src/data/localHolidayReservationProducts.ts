import type { HamReservationProduct } from "@/services/hamReservations";
import type { RoastGrade, RoastReservationProduct } from "@/services/roastReservations";

const grades: RoastGrade[] = ["USDA Prime", "USDA Choice"];
const seasonings = ["Plain", "Seasoned"] as const;

export const localRoastProducts: RoastReservationProduct[] = [7, 5, 4, 3, 2].map(bones => ({
  id: -bones,
  name: `${bones} Bone Standing Rib Roast`,
  variations: grades.flatMap((grade, gradeIndex) =>
    seasonings.map((seasoning, seasoningIndex) => ({
      id: -(bones * 10 + gradeIndex * 2 + seasoningIndex),
      grade,
      seasoning,
      attributeName: "Grade",
      stockManaged: true,
      stockQuantity: 10,
      inStock: true,
    })),
  ),
}));

export const localHamProducts: HamReservationProduct[] = [
  "Kruse Bone-In Ham",
  "Siesel’s Double Smoked Ham",
].map((name, index) => ({
  id: -(index + 1),
  name,
  variations: ["Half Ham", "Whole Ham"].map((value, sizeIndex) => ({
    id: -(index * 2 + sizeIndex + 1),
    attributes: [{ attribute: "size", name: "Size", value }],
    stockManaged: true,
    usesParentStock: false,
    stockQuantity: 10,
    inStock: true,
  })),
}));
