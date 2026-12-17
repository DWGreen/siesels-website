import { NextRequest, NextResponse } from "next/server";
import { cookieOptions, FLOW_COOKIE, secretPattern, siteOrigin, STAFF_COOKIE, staffRequest } from "@/lib/staffAuth";
import { getReservationStoreLocation, reservationPagePaths, staffReservationPages } from "@/data/storeLocations";

export async function GET(request: NextRequest) {
  const origin = siteOrigin(request);
  if (!origin) return new NextResponse("Forbidden", { status: 403 });
  const [state, verifier, requestedType, storeId] = (request.cookies.get(FLOW_COOKIE)?.value ?? "").split(".");
  const params = request.nextUrl.searchParams;
  const redirect = (path: string) => {
    const response = NextResponse.redirect(new URL(path, origin), 303);
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Cache-Control", "private, no-store");
    response.cookies.set(FLOW_COOKIE, "", { ...cookieOptions, maxAge: 0 });
    return response;
  };
  if (!secretPattern.test(state) || state !== params.get("state") || !secretPattern.test(verifier)) {
    return redirect("/staff?error=expired");
  }
  if (params.get("error") === "denied") return redirect("/staff?error=denied");
  const code = params.get("code");
  if (!code || !secretPattern.test(code)) return redirect("/staff?error=expired");
  const result = await staffRequest("exchange", { origin, code, verifier });
  if (!result?.token || !secretPattern.test(result.token) || typeof result.expires !== "number" || result.expires * 1000 <= Date.now()) {
    return redirect("/staff?error=expired");
  }
  const type = staffReservationPages.find(value => value === requestedType);
  const store = getReservationStoreLocation(storeId);
  const response = redirect(`/staff${type ? reservationPagePaths[type] : ""}${store ? `?store=${store.id}` : ""}`);
  response.cookies.set(STAFF_COOKIE, result.token, { ...cookieOptions, expires: new Date(result.expires * 1000) });
  return response;
}
