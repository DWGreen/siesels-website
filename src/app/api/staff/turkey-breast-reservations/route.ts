import { createTurkeyReservationHandler } from "@/lib/turkeyReservationHandler";
export const dynamic = "force-dynamic";
export const POST = createTurkeyReservationHandler("turkey-breast", { staff: true });
