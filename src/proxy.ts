import { NextRequest, NextResponse } from "next/server";
import { isDisabledRoute } from "@/config/disabledFeatures";

import { STAFF_COOKIE, siteOrigin, verifyStaffSession } from "@/lib/staffAuth";
import { reservationPagePaths, staffReservationPages } from "@/data/storeLocations";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/staff" || path.startsWith("/staff/") || path.startsWith("/api/staff/")) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  if ((request.method === "GET" || request.method === "HEAD") &&
      (path === "/holiday-meats" || staffReservationPages.some(type => reservationPagePaths[type] === path)) &&
      request.cookies.has(STAFF_COOKIE)) {
    const origin = siteOrigin(request);
    if (origin && await verifyStaffSession(request.cookies.get(STAFF_COOKIE)?.value)) {
      const destination = path === "/holiday-meats" ? "/staff" : `/staff${path}`;
      return NextResponse.redirect(new URL(destination + request.nextUrl.search, origin), {
        status: 307, headers: { "Cache-Control": "private, no-store" },
      });
    }
  }
  if (!isDisabledRoute(request.nextUrl.pathname)) return NextResponse.next();

  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ message: "Not found." }, { status: 404, headers });
  }
  return new NextResponse("Not found.", { status: 404, headers });
}

export const config = {
  matcher: [
    "/staff/:path*",
    "/api/staff/:path*",
    "/holiday-meats",
    "/gift-cards/:path*",
    "/turkey-reservations/:path*",
    "/turkey-breast-reservations/:path*",
    "/api/turkey-reservations/:path*",
    "/api/turkey-breast-reservations/:path*",
    "/ham-reservations/:path*",
    "/roast-reservations/:path*",
    "/turducken/:path*",
    "/api/ham-reservations/:path*",
    "/api/roast-reservations/:path*",
    "/sandwiches/:path*",
    "/cooking/:path*",
    "/recipes/:path*",
    "/api/gift-cards/:path*",
    "/api/recipes/:path*",
    "/api/cart/:path*",
    "/api/checkout/:path*",
    "/api/stripe/:path*",
    "/debug/stripe/:path*",
  ],
};
