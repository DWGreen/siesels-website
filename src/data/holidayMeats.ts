import { reservationPagePaths } from "./storeLocations";

export const holidayMeats = [
  {
    title: "Turkey",
    type: "turkey",
    href: reservationPagePaths["turkey"],
    image: "/images/holiday-meats/turkey_with_logo.optimized-469a6c3aac.webp",
    description: "Whole turkeys, fresh and premium quality, perfect for your holiday table.",
  },
  {
    title: "Ham",
    type: "ham",
    href: reservationPagePaths["ham"],
    image: "/images/holiday-meats/ham_with_logo.optimized-0e9e46eecf.webp",
    description: "Traditional and specialty hams, ready to make your holiday meal special.",
  },
  {
    title: "Standing Rib Roast",
    type: "roast",
    href: reservationPagePaths["roast"],
    image: "/images/holiday-meats/roast_with_logo.optimized-b06f0fc7b2.webp",
    description: "Premium bone-in rib roasts for an impressive and unforgettable holiday meal.",
  },
  {
    title: "Turkey Breast",
    type: "turkey-breast",
    href: reservationPagePaths["turkey-breast"],
    image: "/images/holiday-meats/breast_with_logo.optimized-b9d4d43afd.webp",
    description: "Tender and flavorful turkey breasts, a delicious option for smaller gatherings.",
  },
  {
    title: "Turducken",
    type: "turducken",
    href: reservationPagePaths["turducken"],
    image: "/images/holiday-meats/turducken_logo.optimized-a07bff5e2f.webp",
    description: "A turkey, duck, and chicken centerpiece for your holiday table. Call your store to order.",
  },
] as const;
