import { afterEach, describe, expect, it, vi } from "vitest";
import { createStaffTurkeyToken, getStaffTurkeyPassword, isSameOriginRequest, staffPasswordMatches, verifyStaffTurkeyToken } from "./staffTurkeyAuth";
import { POST } from "@/app/staff/turkey-reservations/auth/route";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
afterEach(() => vi.unstubAllEnvs());

const password = "test-only-password-$-with-special-characters";
const now = Date.parse("2026-11-18T18:00:00Z");

describe("staff turkey authentication", () => {
  it("validates the public HTTP host behind a proxy rather than the internal Next hostname", () => {
    const request = new Request("http://localhost:3000/staff/turkey-reservations/auth", { headers: {
      host: "example.test", origin: "https://example.test", "x-forwarded-proto": "https",
    } });
    expect(isSameOriginRequest(request)).toBe(true);
    request.headers.set("origin", "https://attacker.test");
    expect(isSameOriginRequest(request)).toBe(false);
  });
  it("rejects missing, expired, forged, or password-rotated sessions", () => {
    const token = createStaffTurkeyToken(password, now);
    expect(verifyStaffTurkeyToken(token, password, now)).toBe(true);
    expect(verifyStaffTurkeyToken(token, password, now + 8 * 60 * 60 * 1000)).toBe(false);
    expect(verifyStaffTurkeyToken(token, "new-password", now)).toBe(false);
    expect(verifyStaffTurkeyToken(token.slice(0, -1), password, now)).toBe(false);
    expect(verifyStaffTurkeyToken(undefined, password, now)).toBe(false);
    expect(verifyStaffTurkeyToken(token, "", now)).toBe(false);
    expect(verifyStaffTurkeyToken(token, password, now - 1000)).toBe(false);
  });
  it("requires the configured password and supports the Amplify encoding", () => {
    expect(staffPasswordMatches(password, password)).toBe(true);
    expect(staffPasswordMatches("wrong", password)).toBe(false);
    expect(staffPasswordMatches("", "")).toBe(false);
    vi.stubEnv("STAFF_TURKEY_PASSWORD", "");
    vi.stubEnv("STAFF_TURKEY_PASSWORD_BASE64", Buffer.from(password).toString("base64"));
    expect(getStaffTurkeyPassword()).toBe(password);
  });
  const login = (value: string, origin = "https://example.test", extra = "") => POST(new Request("https://example.test/staff/turkey-reservations/auth", {
    method: "POST", headers: { origin, "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": "test-auth" },
    body: `password=${encodeURIComponent(value)}${extra}`,
  }));
  it("only grants a signed HttpOnly session for a correct same-origin login", async () => {
    vi.stubEnv("STAFF_TURKEY_PASSWORD", password);
    const wrong = await login("wrong");
    expect(wrong.status).toBe(303);
    expect(wrong.headers.get("set-cookie")).toBeNull();
    expect(wrong.headers.get("location")).toContain("error=password");
    expect((await login(password, "https://attacker.test")).status).toBe(403);
    const accepted = await login(password, undefined, "&store=iowa-meat-farms");
    expect(accepted.status).toBe(303);
    expect(accepted.headers.get("location")).toBe("https://example.test/staff/turkey-reservations?store=iowa-meat-farms");
    expect(accepted.headers.get("set-cookie")).toContain("HttpOnly");
    expect(accepted.headers.get("set-cookie")).toContain("SameSite=strict");
    expect(verifyStaffTurkeyToken(accepted.cookies.get("staff_turkey_session")?.value, password)).toBe(true);
    expect(accepted.headers.get("set-cookie")).not.toContain(password);
  });
  it("fails closed when the password is not configured and clears sessions on logout", async () => {
    vi.stubEnv("STAFF_TURKEY_PASSWORD", ""); vi.stubEnv("STAFF_TURKEY_PASSWORD_BASE64", "");
    expect((await login(password)).status).toBe(503);
    expect((await login("", undefined, "&action=logout")).headers.get("set-cookie")).toContain("Max-Age=0");
  });
  it("limits repeated password guesses", async () => {
    vi.stubEnv("STAFF_TURKEY_PASSWORD", password);
    let response;
    for (let count = 0; count < 11; count++) response = await login("wrong");
    expect(response?.status).toBe(429);
  });
});
