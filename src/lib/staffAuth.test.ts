import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { GET as shortcut, POST } from "@/app/staff/auth/route";
import { GET } from "@/app/staff/auth/callback/route";
import { FLOW_COOKIE, STAFF_COOKIE, isSameOriginRequest, verifyStaffSession } from "./staffAuth";
import { proxy } from "@/proxy";

const origin = "http://localhost:3000";
const wordpress = "http://siesels.local";
const session = "a".repeat(64);
const expires = Math.floor(Date.now() / 1000) + 3600;
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("WP_API_URL", wordpress);
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const post = (fields: Record<string, string>, from = origin) => POST(new NextRequest(origin + "/staff/auth", {
  method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", origin: from, cookie: STAFF_COOKIE + "=" + session }, body: new URLSearchParams(fields).toString(),
}));

async function begin() {
  const response = await post({ type: "roast", store: "iowa-meat-farms" });
  const url = new URL(response.headers.get("location")!);
  const flow = response.cookies.get(FLOW_COOKIE)!;
  expect(flow.httpOnly).toBe(true);
  expect(flow.maxAge).toBe(600);
  expect(url.origin).toBe(wordpress);
  const [state, verifier] = flow.value.split(".");
  expect(url.searchParams.get("state")).toBe(state);
  expect(url.searchParams.get("challenge")).toBe(createHash("sha256").update(verifier).digest("base64url"));
  expect(url.href).not.toContain(verifier);
  return { state, verifier, cookie: FLOW_COOKIE + "=" + flow.value };
}

function callback(cookie: string, state: string) {
  return GET(new NextRequest(origin + "/staff/auth/callback?code=" + "c".repeat(64) + "&state=" + state, { headers: { cookie } }));
}

it("binds the WordPress code to the initiating browser and restores a validated staff route", async () => {
  const flow = await begin();
  for (const response of [await callback("", flow.state), await callback(flow.cookie, "d".repeat(64))]) {
    expect(response.cookies.has(STAFF_COOKIE)).toBe(false);
    expect(response.headers.get("location")).toContain("error=expired");
  }
  expect(fetchMock).not.toHaveBeenCalled();
  fetchMock.mockResolvedValueOnce(Response.json({ token: session, expires }));
  const result = await callback(flow.cookie, flow.state);
  expect(result.headers.get("location")).toBe(origin + "/staff/roast-reservations?store=iowa-meat-farms");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).verifier).toBe(flow.verifier);
  expect(result.cookies.get(STAFF_COOKIE)).toMatchObject({ httpOnly: true, sameSite: "lax", expires: new Date(expires * 1000) });
  expect(result.cookies.get(FLOW_COOKIE)?.maxAge).toBe(0);
  expect(result.headers.get("referrer-policy")).toBe("no-referrer");
});

it("rejects cross-origin logins and logouts, including a forged origin behind a proxy", async () => {
  for (const action of ["login", "logout"]) expect((await post({ action }, "https://other.test")).status).toBe(403);
  expect(isSameOriginRequest(new Request("http://internal/staff", { headers: { host: "other.test", origin: "https://other.test", "x-forwarded-proto": "https" } }))).toBe(false);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("rejects invalid, expired, revoked and unavailable WordPress sessions", async () => {
  expect(await verifyStaffSession("old-password-cookie")).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
  fetchMock.mockResolvedValueOnce(Response.json({ name: "Staff", expires: 1 }))
    .mockResolvedValueOnce(new Response(null, { status: 401 })).mockRejectedValueOnce(new Error("offline"));
  for (let i = 0; i < 3; i++) expect(await verifyStaffSession(session)).toBeNull();
});

it("redirects public ordering links only for verified staff sessions", async () => {
  const request = new NextRequest(origin + "/ham-reservations?store=siesels-meats", { headers: { cookie: STAFF_COOKIE + "=" + session } });
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 })).mockResolvedValueOnce(Response.json({ name: "Staff", expires }));
  expect((await proxy(request)).headers.has("location")).toBe(false);
  expect((await proxy(request)).headers.get("location")).toBe(origin + "/staff/ham-reservations?store=siesels-meats");
});

it("clears local access and uses a one-time WordPress logout ticket", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ ticket: "f".repeat(64) }));
  const response = await post({ action: "logout" });
  expect(response.cookies.get(STAFF_COOKIE)?.maxAge).toBe(0);
  expect(response.headers.get("location")).toContain(wordpress + "/wp-admin/admin-post.php?action=siesels_staff_logout");
  expect(response.headers.get("location")).not.toContain(session);
});

it.each(["ham", "roast", "turkey", "turkey-breast"])("returns WooCommerce staff to the %s form and selected pickup store", async type => {
  const url = origin + "/staff/auth?type=" + type + "&store=iowa-meat-farms";
  const expected = origin + "/staff/" + type + "-reservations?store=iowa-meat-farms";
  const start = shortcut(new NextRequest(url, { headers: { referer: wordpress + "/" } }));
  const flow = start.cookies.get(FLOW_COOKIE)!;
  fetchMock.mockResolvedValueOnce(Response.json({ token: session, expires }));
  const result = await callback(FLOW_COOKIE + "=" + flow.value, flow.value.split(".")[0]);
  expect(result.headers.get("location")).toBe(expected);
  const fallback = shortcut(new NextRequest(url));
  expect(fallback.headers.get("location")).toBe(expected);
  expect(fallback.cookies.has(STAFF_COOKIE)).toBe(false);
});

it("discards unrecognized reservation and location values", () => {
  const response = shortcut(new NextRequest(origin + "/staff/auth?type=other&store=unknown"));
  expect(response.headers.get("location")).toBe(origin + "/staff");
});
