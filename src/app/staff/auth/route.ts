import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { cookieOptions, FLOW_COOKIE, isSameOriginRequest, secretPattern, siteOrigin, STAFF_COOKIE, staffRequest, wordpressOrigin } from "@/lib/staffAuth";
import { getReservationStoreLocation, reservationPagePaths, staffReservationPages } from "@/data/storeLocations";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return new NextResponse("Forbidden", { status: 403 });
  const origin = request.headers.get("origin")!;
  const form = await request.formData();
  if (form.get("action") === "logout") {
    const token = request.cookies.get(STAFF_COOKIE)?.value;
    const ticket = token && secretPattern.test(token) ? (await staffRequest("logout", { token }))?.ticket : null;
    const destination = ticket && secretPattern.test(ticket)
      ? `${wordpressOrigin()}/wp-admin/admin-post.php?action=siesels_staff_logout&ticket=${ticket}`
      : `${origin}/staff?error=logout`;
    const response = NextResponse.redirect(destination, 303);
    response.cookies.set(STAFF_COOKIE, "", { ...cookieOptions, maxAge: 0 });
    response.cookies.set(FLOW_COOKIE, "", { ...cookieOptions, maxAge: 0 });
    return response;
  }

  return beginLogin(origin, form);
}

// A dashboard visit may start authorization, but cannot grant a session.
export function GET(request: NextRequest) {
  const origin = siteOrigin(request);
  if (!origin) return new NextResponse("Forbidden", { status: 403 });
  if (request.headers.get("referer") !== wordpressOrigin() + "/") {
    const { type, store } = selection(request.nextUrl.searchParams);
    const path = type ? reservationPagePaths[type] : "";
    return NextResponse.redirect(`${origin}/staff${path}${store ? `?store=${store.id}` : ""}`, 303);
  }
  return beginLogin(origin, request.nextUrl.searchParams);
}

function selection(form: FormData | URLSearchParams) {
  const type = staffReservationPages.find(value => value === form.get("type"));
  const store = getReservationStoreLocation(String(form.get("store") ?? ""));
  return { type, store };
}

function beginLogin(origin: string, form: FormData | URLSearchParams) {
  const { type, store } = selection(form);
  const state = randomBytes(32).toString("hex");
  const verifier = randomBytes(32).toString("hex");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const url = new URL("/wp-admin/admin-post.php", wordpressOrigin());
  url.search = new URLSearchParams({ action: "siesels_staff_authorize", origin, state, challenge }).toString();
  const response = NextResponse.redirect(url, 303);
  response.cookies.set(FLOW_COOKIE, [state, verifier, type ?? "", store?.id ?? ""].join("."), { ...cookieOptions, maxAge: 600 });
  return response;
}
