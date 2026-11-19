import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const STAFF_TURKEY_COOKIE = "staff_turkey_session";
export const STAFF_TURKEY_SESSION_SECONDS = 8 * 60 * 60;

export function getStaffTurkeyPassword() {
  return process.env.STAFF_HOLIDAY_PASSWORD || Buffer.from(process.env.STAFF_HOLIDAY_PASSWORD_BASE64 ?? "", "base64").toString("utf8") || process.env.STAFF_TURKEY_PASSWORD || Buffer.from(process.env.STAFF_TURKEY_PASSWORD_BASE64 ?? "", "base64").toString("utf8");
}

function signature(value: string, password: string) {
  return createHmac("sha256", password).update(`staff-turkey:${value}`).digest("hex");
}

export function staffPasswordMatches(candidate: string, password = getStaffTurkeyPassword()) {
  if (!password || candidate.length > 1024) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(candidate), digest(password));
}

export function createStaffTurkeyToken(password: string, now = Date.now()) {
  if (!password) throw new Error("Staff password is not configured.");
  const expires = String(Math.floor(now / 1000) + STAFF_TURKEY_SESSION_SECONDS);
  return `${expires}.${signature(expires, password)}`;
}

export function verifyStaffTurkeyToken(token: string | undefined, password = getStaffTurkeyPassword(), now = Date.now()) {
  if (!password || !token || token.length > 100) return false;
  const match = token.match(/^(\d{10})\.([a-f0-9]{64})$/);
  if (!match) return false;
  const expires = Number(match[1]);
  const current = Math.floor(now / 1000);
  if (expires <= current || expires > current + STAFF_TURKEY_SESSION_SECONDS) return false;
  return timingSafeEqual(Buffer.from(match[2], "hex"), Buffer.from(signature(match[1], password), "hex"));
}

export async function isStaffTurkeyAuthenticated() {
  return verifyStaffTurkeyToken((await cookies()).get(STAFF_TURKEY_COOKIE)?.value);
}

export function isSameOriginRequest(request: Request) {
  const url = new URL(request.url);
  // Next's request URL can use an internal hostname behind a proxy. Compare
  // the browser's Origin with the actual HTTP Host instead.
  const host = request.headers.get("host") || url.host;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.replace(":", "");
  return request.headers.get("origin") === `${protocol}://${host}`;
}
