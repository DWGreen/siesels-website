import { cache } from "react";
import { cookies } from "next/headers";

const production = process.env.NODE_ENV === "production";
export const STAFF_COOKIE = production ? "__Host-staff_session" : "staff_session";
export const FLOW_COOKIE = production ? "__Host-staff_flow" : "staff_flow";
export const cookieOptions = { httpOnly: true, secure: production, sameSite: "lax" as const, path: "/" };
export const secretPattern = /^[0-9a-f]{64}$/;

export function wordpressOrigin() {
  if (production) return "https://manage.bestmeatssandiego.com";
  const url = new URL(process.env.WP_API_URL || process.env.NEXT_PUBLIC_WP_URL || "");
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Secure WordPress URL required.");
  return url.origin;
}

export function siteOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.slice(0, -1);
  const origin = `${protocol}://${host}`;
  const allowed = production
    ? ["https://www.bestmeatssandiego.com", "https://bestmeatssandiego.com"]
    : ["http://localhost:3000", "http://127.0.0.1:3000"];
  return allowed.includes(origin) ? origin : null;
}

export function isSameOriginRequest(request: Request) {
  const origin = siteOrigin(request);
  return !!origin && request.headers.get("origin") === origin;
}

type StaffResponse = { token?: string; expires?: number; name?: string; ticket?: string };

export async function staffRequest(operation: "session" | "exchange" | "logout", body: Record<string, string>): Promise<StaffResponse | null> {
  try {
    const response = await fetch(`${wordpressOrigin()}/wp-json/siesels/v1/staff/${operation}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(6000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function verifyStaffSession(token?: string) {
  if (!token || !secretPattern.test(token)) return null;
  const result = await staffRequest("session", { token });
  if (typeof result?.expires !== "number" || result.expires * 1000 <= Date.now() || typeof result.name !== "string") return null;
  return { token, name: result.name, expiresAt: result.expires * 1000 };
}

// React cache deduplicates layout and page checks within a single server render.
export const getStaffSession = cache(async () => verifyStaffSession((await cookies()).get(STAFF_COOKIE)?.value));
