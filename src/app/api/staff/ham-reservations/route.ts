import { createHamReservationHandler } from "@/lib/hamReservationHandler";
export const dynamic = "force-dynamic";
export const POST = createHamReservationHandler({ staff: true });
