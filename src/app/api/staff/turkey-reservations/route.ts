import { createTurkeyReservationHandler } from "@/lib/turkeyReservationHandler";

export const dynamic = "force-dynamic";
export const POST = createTurkeyReservationHandler("turkey", { staff: true });
