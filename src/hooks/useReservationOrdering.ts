"use client";

import { useEffect, useState } from "react";
import { localHolidayOrderingEnabled } from "@/config/reservationAvailability";
import { ReservationType } from "@/data/storeLocations";
import { getPublicReservationOrderingStatus as getReservationOrderingStatus } from "@/utils/reservationOrdering";

export function useReservationOrdering(type: ReservationType) {
  const [status, setStatus] = useState<ReturnType<typeof getReservationOrderingStatus>>(() => localHolidayOrderingEnabled
    ? getReservationOrderingStatus(type)
    : { isOpen: false, message: null });

  useEffect(() => {
    const refresh = () => setStatus(getReservationOrderingStatus(type));
    refresh();
    const interval = setInterval(refresh, 60_000);
    return () => clearInterval(interval);
  }, [type]);

  return status;
}
