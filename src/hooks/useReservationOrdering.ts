"use client";

import { useEffect, useState } from "react";
import { localHolidayOrderingEnabled } from "@/config/reservationAvailability";
import { ReservationType } from "@/data/storeLocations";
import { getPublicReservationOrderingStatus as getReservationOrderingStatus, getScheduledOrderingStatus, type ReservationSchedule } from "@/utils/reservationOrdering";

export function useReservationOrdering(type: ReservationType, schedule?: ReservationSchedule) {
  const [status, setStatus] = useState<ReturnType<typeof getReservationOrderingStatus>>(() => schedule ? getScheduledOrderingStatus(type, schedule) : localHolidayOrderingEnabled
    ? getReservationOrderingStatus(type)
    : { isOpen: false, message: null });

  useEffect(() => {
    const refresh = () => setStatus(schedule ? getScheduledOrderingStatus(type, schedule) : getReservationOrderingStatus(type));
    refresh();
    const interval = setInterval(refresh, 60_000);
    return () => clearInterval(interval);
  }, [type, schedule]);

  return status;
}
