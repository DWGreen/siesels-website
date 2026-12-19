import { loadReservationSchedule } from "@/lib/reservationSchedule";
import { isSameOriginRequest, getStaffSession } from "@/lib/staffAuth";
import { reservationProductMatchesStore } from "@/config/reservationProducts";
import { normalizeReservationPhone, RESERVATION_PHONE_ERROR } from "@/utils/reservationPhone";
import { NextResponse } from "next/server";
import { getWooCommerceApi } from "@/lib/woocommerce";
import { readStoreApiSession, writeStoreApiSession } from "@/lib/storeApiSession";
import { StoreApiError, callStoreApi, StoreApiSession } from "@/lib/wooCommerceStoreApi";
import { staffReservationPages, staffReservationPickupWindow, getReservationStoreLocation } from "@/data/storeLocations";
import { getPublicReservationOrderingStatus as getReservationOrderingStatus, isReservationPickupDateAllowed, getScheduledOrderingStatus } from "@/utils/reservationOrdering";
import { getGrade, getRoastSeasoning, getRoastEasyCarve } from "@/services/roastReservations";

export function createRoastReservationHandler(options: { staff?: boolean } = {}) {
  const SESSION_COOKIE_PREFIX = options.staff ? "wc_staff_roast_reservation" : "wc_roast_reservation";
  const ROAST_CATEGORY_ID = 41;

  type RoastLineRequest = { productId: number; variationId: number; grade: string; seasoning?: string | null; easyCarve?: boolean; quantity: number };
  type RequestBody = {
    pickupDate?: string;
    storeLocationId?: string;
    notes?: string;
    customer?: { firstName?: string; lastName?: string; email?: string; phone?: string };
    items?: RoastLineRequest[];
  };

  function respond(body: unknown, status: number, session: StoreApiSession) {
    return writeStoreApiSession(NextResponse.json(body, { status }), session, SESSION_COOKIE_PREFIX);
  }

  async function validateLines(lines: RoastLineRequest[], storeId: string): Promise<string | null> {
    const api = getWooCommerceApi();

    for (const line of lines) {
      if ((line.easyCarve !== undefined && typeof line.easyCarve !== "boolean") || !Number.isInteger(line.productId) || line.productId < 1 || !Number.isInteger(line.variationId) || line.variationId < 1 || !Number.isInteger(line.quantity) || line.quantity < 1 || !["USDA Prime", "USDA Choice"].includes(line.grade)) {
        return "Choose a valid roast cut, grade, and quantity.";
      }

      try {
        const [parentResponse, variationResponse] = await Promise.all([
          api.get(`products/${line.productId}`),
          api.get(`products/${line.productId}/variations/${line.variationId}`),
        ]);
        const parent = parentResponse.data;
        const variation = variationResponse.data;
        const categoryMatch = parent.categories?.some((category: { id: number }) => category.id === ROAST_CATEGORY_ID);
        const variationGrade = getGrade(variation);
        const variationSeasoning = getRoastSeasoning(variation);
        const variationEasyCarve = getRoastEasyCarve(variation);

        if (!reservationProductMatchesStore(parent, storeId) || parent.status !== "publish" || parent.type !== "variable" || !categoryMatch || variation.status !== "publish" || variationGrade !== line.grade || (variationEasyCarve !== null && variationEasyCarve !== (line.easyCarve ?? false)) || variationSeasoning !== (line.seasoning ?? null)) {
          return "One of the selected roast options is no longer available.";
        }
        const stockManaged = variation.manage_stock === true || parent.manage_stock === true;
        const stockQuantity = variation.manage_stock === true
          ? variation.stock_quantity
          : parent.stock_quantity;
        const inStock = variation.stock_status !== "outofstock" && parent.stock_status !== "outofstock";
        if (!stockManaged || !inStock) {
          return `${parent.name} (${line.grade}) is not available for reservation yet.`;
        }
        if (typeof stockQuantity === "number" && lines.filter(item => item.variationId === line.variationId).reduce((sum, item) => sum + item.quantity, 0) > stockQuantity) {
          return `The requested quantity for ${parent.name} (${line.grade}) exceeds the amount available.`;
        }
      } catch {
        return "Unable to verify roast availability. Please try again.";
      }
    }

    return null;
  }


  return async function POST(request: Request) {
    if (options.staff && !staffReservationPages.includes("roast")) return NextResponse.json({ message: "Not found." }, { status: 404 });
    const staff = options.staff && isSameOriginRequest(request) ? await getStaffSession() : null;
    if (options.staff && !staff) {
      return NextResponse.json({ message: "Sign in to staff ordering before placing a reservation." }, { status: 401 });
    }
    let session = await readStoreApiSession(SESSION_COOKIE_PREFIX);

    try {
      const schedule = staff ? undefined : await loadReservationSchedule("roast");
      const ordering = staff ? null : schedule ? getScheduledOrderingStatus("roast", schedule) : getReservationOrderingStatus("roast");
      if (ordering && !ordering.isOpen) {
        return respond({ message: ordering.message }, 403, session);
      }
      const body = (await request.json()) as RequestBody;
      const pickupDate = body.pickupDate ?? "";
      const storeLocation = getReservationStoreLocation(body.storeLocationId);
      const firstName = typeof body.customer?.firstName === "string" ? body.customer.firstName.trim() : "";
      const lastName = typeof body.customer?.lastName === "string" ? body.customer.lastName.trim() : "";
      const email = typeof body.customer?.email === "string" ? body.customer.email.trim() : "";
      const phone = normalizeReservationPhone(body.customer?.phone);
      const notes = typeof body.notes === "string" ? body.notes.trim() : "";
      const items = body.items ?? [];

      const pickupAllowed = isReservationPickupDateAllowed("roast", pickupDate, undefined, staff ? staffReservationPickupWindow : schedule?.pickup);
      if (!pickupAllowed) {
        return respond({ message: "Choose a pickup date within the current reservation window." }, 400, session);
      }
      if (!firstName || !lastName || (email !== "" && !/^\S+@\S+\.\S+$/.test(email))) {
        return respond({ message: "Enter your first and last name and a valid email address if provided." }, 400, session);
      }
      if (!storeLocation) {
        return respond({ message: "Choose a valid pickup location." }, 400, session);
      }
      if (!phone) {
        return respond({ message: RESERVATION_PHONE_ERROR }, 400, session);
      }
      if (Buffer.byteLength(notes, "utf8") > 2000) {
        return respond({ message: "Reservation notes must be 500 characters or fewer." }, 400, session);
      }
      if (!items.length) {
        return respond({ message: "Add at least one roast to your reservation." }, 400, session);
      }

      const validationError = await validateLines(items, storeLocation.id);
      if (validationError) return respond({ message: validationError }, 400, session);

      await callStoreApi("/cart", { session }).then(result => { session = result.session; });
      const clearResult = await callStoreApi("/cart/items", { session, method: "DELETE" });
      session = clearResult.session;

      for (const item of items) {
        const addResult = await callStoreApi("/cart/add-item", {
          session,
          method: "POST",
          body: JSON.stringify({
            id: item.variationId,
            quantity: item.quantity,
            siesels_selection_metadata: `Pickup location: ${storeLocation.name} (${storeLocation.id})\nGrade: ${item.grade}${item.seasoning ? `\nSeasoning: ${item.seasoning}` : ""}\nEasy Carve: ${item.easyCarve ? "Yes" : "No"}`,
          }),
        });
        session = addResult.session;
      }

      const checkout = await callStoreApi<Record<string, unknown>>("/checkout/reservation", {
        session,
        headers: staff ? { "X-Siesels-Staff-Session": staff.token } : undefined,
        method: "POST",
        body: JSON.stringify({
          billing_address: {
            first_name: firstName,
            last_name: lastName,
            company: "",
            address_1: "",
            address_2: "",
            city: "",
            state: "",
            postcode: "",
            email,
            phone,
            country: "US",
          },
          customer_note: `Standing rib roast reservation. Pickup location: ${storeLocation.name} (${storeLocation.id}). Pickup date: ${pickupDate}. No payment collected online.${notes ? `\nReservation notes:\n${notes}` : ""}`,
        }),
      });
      session = checkout.session;

      const response = respond(checkout.data, 200, session);
      try {
        const emptied = await callStoreApi("/cart/items", { session, method: "DELETE" });
        return writeStoreApiSession(response, emptied.session, SESSION_COOKIE_PREFIX);
      } catch (error) {
        console.error("Roast reservation created; cart cleanup failed:", error);
        return response;
      }
    } catch (error) {
      if (error instanceof StoreApiError) return respond(error.body ?? { message: error.message }, error.status, session);
      console.error("Roast reservation submission failed:", error);
      return respond({ message: "Unable to submit roast reservation. Please try again." }, 500, session);
    }
  };
}
