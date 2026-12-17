import { loadReservationSchedule } from "@/lib/reservationSchedule";
import { isSameOriginRequest, getStaffSession } from "@/lib/staffAuth";
import { normalizeReservationPhone, RESERVATION_PHONE_ERROR } from "@/utils/reservationPhone";
import { NextResponse } from "next/server";
import { staffReservationPages, staffReservationPickupWindow, getReservationStoreLocation } from "@/data/storeLocations";
import { readStoreApiSession, writeStoreApiSession } from "@/lib/storeApiSession";
import { callStoreApi, StoreApiError, StoreApiSession } from "@/lib/wooCommerceStoreApi";
import { getHamReservationProducts, validateHamReservationLines } from "@/services/hamReservations";
import { getPublicReservationOrderingStatus as getReservationOrderingStatus, isReservationPickupDateAllowed, getScheduledOrderingStatus } from "@/utils/reservationOrdering";

export function createHamReservationHandler(options: { staff?: boolean } = {}) {
  const SESSION_COOKIE_PREFIX = options.staff ? "wc_staff_ham_reservation" : "wc_ham_reservation";

  function respond(body: unknown, status: number, session: StoreApiSession) {
    return writeStoreApiSession(NextResponse.json(body, { status }), session, SESSION_COOKIE_PREFIX);
  }

  return async function POST(request: Request) {
    if (options.staff && !staffReservationPages.includes("ham")) return NextResponse.json({ message: "Not found." }, { status: 404 });
    const staff = options.staff && isSameOriginRequest(request) ? await getStaffSession() : null;
    if (options.staff && !staff) {
      return NextResponse.json({ message: "Sign in to staff ordering before placing a reservation." }, { status: 401 });
    }
    let session = await readStoreApiSession(SESSION_COOKIE_PREFIX);
    try {
      const schedule = await loadReservationSchedule("ham");
      const ordering = schedule ? getScheduledOrderingStatus("ham", schedule) : getReservationOrderingStatus("ham");
      if ((schedule || !options.staff) && !ordering.isOpen) return respond({ message: ordering.message }, 403, session);
      const body = await request.json();
      const pickupDate = typeof body.pickupDate === "string" ? body.pickupDate : "";
      const store = getReservationStoreLocation(body.storeLocationId);
      const firstName = typeof body.customer?.firstName === "string" ? body.customer.firstName.trim() : "";
      const lastName = typeof body.customer?.lastName === "string" ? body.customer.lastName.trim() : "";
      const email = typeof body.customer?.email === "string" ? body.customer.email.trim() : "";
      const phone = normalizeReservationPhone(body.customer?.phone);
      const notes = typeof body.notes === "string" ? body.notes.trim() : "";
      const items: Array<{ productId: number; variationId: number; quantity: number }> = Array.isArray(body.items) ? body.items : [];
      if (!isReservationPickupDateAllowed("ham", pickupDate, undefined, schedule?.pickup ?? (options.staff ? staffReservationPickupWindow : undefined))) {
        return respond({ message: "Choose a pickup date within the current reservation window." }, 400, session);
      }
      if (!store || !firstName || !lastName || (email !== "" && !/^\S+@\S+\.\S+$/.test(email))) {
        return respond({ message: "Choose a pickup location and enter your first and last name and a valid email address if provided." }, 400, session);
      }
      if (!phone) {
        return respond({ message: RESERVATION_PHONE_ERROR }, 400, session);
      }
      if (Buffer.byteLength(notes, "utf8") > 2000) {
        return respond({ message: "Reservation notes must be 500 characters or fewer." }, 400, session);
      }
      if (!items.length || items.length > 100 || items.some(item => !item || !Number.isInteger(item.productId) || item.productId < 1 || !Number.isInteger(item.variationId) || item.variationId < 1 || !Number.isInteger(item.quantity) || item.quantity < 1)) {
        return respond({ message: "Choose valid ham options and quantities." }, 400, session);
      }
      const products = await getHamReservationProducts(store.id);
      const validationError = validateHamReservationLines(products, items);
      if (validationError) return respond({ message: validationError }, 400, session);

      const initial = await callStoreApi("/cart", { session });
      session = initial.session;
      const cleared = await callStoreApi("/cart/items", { session, method: "DELETE" });
      session = cleared.session;
      for (const item of items) {
        const added = await callStoreApi("/cart/add-item", {
          session,
          method: "POST",
          body: JSON.stringify({
            id: item.variationId,
            quantity: item.quantity,
            siesels_selection_metadata: `Pickup location: ${store.name} (${store.id})`,
          }),
        });
        session = added.session;
      }
      const checkout = await callStoreApi<Record<string, unknown>>("/checkout/reservation", {
        session,
        headers: staff ? { "X-Siesels-Staff-Session": staff.token } : undefined,
        method: "POST",
        body: JSON.stringify({
          billing_address: {
            first_name: firstName, last_name: lastName, company: "",
            address_1: "", address_2: "", city: "", state: "", postcode: "",
            email, phone, country: "US",
          },
          customer_note: `Holiday ham reservation. Pickup location: ${store.name} (${store.id}). Pickup date: ${pickupDate}. No payment collected online.${notes ? `\nReservation notes:\n${notes}` : ""}`,
        }),
      });
      session = checkout.session;
      const response = respond(checkout.data, 200, session);
      try {
        const emptied = await callStoreApi("/cart/items", { session, method: "DELETE" });
        return writeStoreApiSession(response, emptied.session, SESSION_COOKIE_PREFIX);
      } catch (error) {
        console.error("Ham reservation created; cart cleanup failed:", error);
        return response;
      }
    } catch (error) {
      if (error instanceof StoreApiError) return respond(error.body ?? { message: error.message }, error.status, session);
      console.error("Ham reservation failed:", error);
      return respond({ message: "Unable to submit ham reservation. Please try again." }, 500, session);
    }
  };
}
