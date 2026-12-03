import { publicReservationPages, reservationPagePaths } from "@/data/storeLocations";

// These unfinished features are intentionally unavailable, including their APIs.
// Keep their implementation so they can be restored when ready to launch.
export const sandwichOrderingEnabled = false;

export const disabledRoutePrefixes = [
  "/gift-cards",
  "/sandwiches",
  "/cooking",
  "/recipes",
  "/api/gift-cards",
  "/api/recipes",
  "/api/cart",
  "/api/checkout",
  "/api/stripe",
  "/debug/stripe",
] as const;

export function isDisabledRoute(pathname: string) {
  const matches = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  return disabledRoutePrefixes.some(matches) || Object.entries(reservationPagePaths).some(([type, path]) =>
    !publicReservationPages.some(page => page === type) && (matches(path) || matches(`/api${path}`)));
}
