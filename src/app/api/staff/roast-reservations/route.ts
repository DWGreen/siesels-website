import { createRoastReservationHandler } from "@/lib/roastReservationHandler";
export const dynamic = "force-dynamic";
export const POST = createRoastReservationHandler({ staff: true });
