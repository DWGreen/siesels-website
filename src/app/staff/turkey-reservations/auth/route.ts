import { NextResponse } from "next/server";
import { getStaffTurkeyPassword, createStaffTurkeyToken, isSameOriginRequest, staffPasswordMatches, STAFF_TURKEY_COOKIE, STAFF_TURKEY_SESSION_SECONDS } from "@/lib/staffTurkeyAuth";
import { getReservationStoreLocation } from "@/data/storeLocations";

export const dynamic = "force-dynamic";

// Bound guessing attempts on each server instance. Never log passwords or tokens.
const attempts = new Map<string, { count: number; until: number }>();

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return new NextResponse("Forbidden", { status: 403 });
  const form = await request.formData();
  const store = getReservationStoreLocation(String(form.get("store") ?? ""));
  const type = ["turkey", "turkey-breast", "ham", "roast"].includes(String(form.get("type"))) ? String(form.get("type")) : "turkey";
  const destination = new URL(`/staff/${type}-reservations`, request.headers.get("origin")!);
  if (store) destination.searchParams.set("store", store.id);
  const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/" };
  if (form.get("action") === "logout") {
    const response = NextResponse.redirect(destination, 303);
    response.cookies.set(STAFF_TURKEY_COOKIE, "", { ...options, maxAge: 0 });
    return response;
  }
  const configuredPassword = getStaffTurkeyPassword();
  if (!configuredPassword) return new NextResponse("Staff ordering password has not been configured.", { status: 503 });
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const attempt = attempts.get(ip) ?? { count: 0, until: now + 15 * 60 * 1000 };
  if (attempt.count >= 10 || attempts.size >= 10000) return new NextResponse("Too many attempts. Try again in 15 minutes.", { status: 429, headers: { "Retry-After": "900" } });
  attempt.count++;
  attempts.set(ip, attempt);
  const password = form.get("password");
  if (typeof password !== "string" || !staffPasswordMatches(password)) {
    destination.searchParams.set("error", "password");
    return NextResponse.redirect(destination, 303);
  }
  attempts.delete(ip);
  const response = NextResponse.redirect(destination, 303);
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(STAFF_TURKEY_COOKIE, createStaffTurkeyToken(configuredPassword), { ...options, maxAge: STAFF_TURKEY_SESSION_SECONDS });
  return response;
}
