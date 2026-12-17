import { loadReservationSchedule } from "@/lib/reservationSchedule";
import { normalizeReservationPhone, RESERVATION_PHONE_ERROR } from "@/utils/reservationPhone";
import { NextResponse } from "next/server";

import { readStoreApiSession, writeStoreApiSession } from "@/lib/storeApiSession";
import { StoreApiError, callStoreApi, StoreApiSession } from "@/lib/wooCommerceStoreApi";
import { validateTurkeyReservationLines, type TurkeyReservationType } from "@/services/turkeyReservations";
import { staffReservationPages, staffReservationPickupWindow, getReservationStoreLocation } from "@/data/storeLocations";
import { getPublicReservationOrderingStatus as getReservationOrderingStatus, getScheduledOrderingStatus } from "@/utils/reservationOrdering";
import { isReservationPickupDateAllowed } from "@/utils/reservationOrdering";
import { isSameOriginRequest, getStaffSession } from "@/lib/staffAuth";

export function createTurkeyReservationHandler(type: TurkeyReservationType = "turkey", options: { staff?: boolean } = {}) {
const SESSION_COOKIE_PREFIX = options.staff ? `wc_staff_${type.replace("-", "_")}_reservation` : type === "turkey-breast" ? "wc_turkey_breast_reservation" : "wc_turkey_reservation";
const reservationLabel = type === "turkey-breast" ? "Turkey breast" : "Turkey";

type ReservationRequest = {
  pickupDate?: string;
  storeLocationId?: string;
  notes?: string;
  customer?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
  };
  items?: Array<{
    productId?: number;
    variationId?: number;
    quantity?: number;
  }>;
};

function reservationResponse(
  body: unknown,
  status: number,
  session: StoreApiSession
) {
  return writeStoreApiSession(
    NextResponse.json(body, { status }),
    session,
    SESSION_COOKIE_PREFIX
  );
}

return async function POST(request: Request) {
  if (options.staff && !staffReservationPages.includes(type)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const staff = options.staff && isSameOriginRequest(request) ? await getStaffSession() : null;
  if (options.staff && !staff) {
    return NextResponse.json({ message: "Sign in to staff ordering before placing a reservation." }, { status: 401 });
  }
  let session = await readStoreApiSession(SESSION_COOKIE_PREFIX);

  try {
    const schedule = await loadReservationSchedule(type);
    const ordering = schedule ? getScheduledOrderingStatus(type, schedule) : getReservationOrderingStatus(type);
    if ((schedule || !options.staff) && !ordering.isOpen) {
      return reservationResponse({ message: ordering.message }, 403, session);
    }
    const body = (await request.json()) as ReservationRequest;
    const pickupDate = body.pickupDate ?? "";
    const storeLocation = getReservationStoreLocation(body.storeLocationId);
    const firstName = typeof body.customer?.firstName === "string" ? body.customer.firstName.trim() : "";
    const lastName = typeof body.customer?.lastName === "string" ? body.customer.lastName.trim() : "";
    const email = typeof body.customer?.email === "string" ? body.customer.email.trim() : "";
    const phone = normalizeReservationPhone(body.customer?.phone);
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const items = (body.items ?? [])
      .map(item => ({
        productId: Number(item.productId),
        ...(item.variationId !== undefined ? { variationId: Number(item.variationId) } : {}),
        quantity: Number(item.quantity),
      }))
      .filter(item => item.quantity > 0);

    if (!isReservationPickupDateAllowed(type, pickupDate, undefined, schedule?.pickup ?? (options.staff ? staffReservationPickupWindow : undefined))) {
      return reservationResponse({ message: "Choose a pickup date within the current reservation window." }, 400, session);
    }

    if (!firstName || !lastName || (email !== "" && !/^\S+@\S+\.\S+$/.test(email))) {
      return reservationResponse(
        { message: "Enter your first and last name and a valid email address if provided." },
        400,
        session
      );
    }

    if (!storeLocation) {
      return reservationResponse({ message: "Choose a valid pickup location." }, 400, session);
    }
    if (!phone) {
      return reservationResponse({ message: RESERVATION_PHONE_ERROR }, 400, session);
    }
    if (Buffer.byteLength(notes, "utf8") > 2000) {
      return reservationResponse({ message: "Reservation notes must be 500 characters or fewer." }, 400, session);
    }

    if (items.length === 0) {
      return reservationResponse(
        { message: "Select at least one turkey size and quantity." },
        400,
        session
      );
    }

    const validationError = await validateTurkeyReservationLines(items, type, storeLocation.id);
    if (validationError) {
      return reservationResponse({ message: validationError }, 400, session);
    }

    const currentCart = await callStoreApi("/cart", { session });
    session = currentCart.session;

    const clearedCart = await callStoreApi("/cart/items", {
      session,
      method: "DELETE",
    });
    session = clearedCart.session;

    for (const item of items) {
      const added = await callStoreApi("/cart/add-item", {
        session,
        method: "POST",
        body: JSON.stringify({
          id: item.variationId ?? item.productId,
          quantity: item.quantity,
          siesels_selection_metadata: `Pickup location: ${storeLocation.name} (${storeLocation.id})`,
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
        customer_note: `${reservationLabel} reservation. Pickup location: ${storeLocation.name} (${storeLocation.id}). Pickup date: ${pickupDate}. No payment collected online.${notes ? `\nReservation notes:\n${notes}` : ""}`,
      }),
    });
    session = checkout.session;

    const response = reservationResponse(checkout.data, 200, session);

    try {
      const clearResult = await callStoreApi("/cart/items", {
        session,
        method: "DELETE",
      });
      session = clearResult.session;
      return writeStoreApiSession(response, session, SESSION_COOKIE_PREFIX);
    } catch (error) {
      console.error("Turkey reservation order created; cart cleanup failed:", error);
      return response;
    }
  } catch (error) {
    if (error instanceof StoreApiError) {
      return reservationResponse(error.body ?? { message: error.message }, error.status, session);
    }

    console.error("Turkey reservation submission failed:", error);
    return reservationResponse(
      { message: "Unable to submit your turkey reservation. Please try again." },
      500,
      session
    );
  }
};
}
