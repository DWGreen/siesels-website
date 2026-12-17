"use client";

import { useEffect, useState } from "react";
import { ReservationType } from "@/data/storeLocations";
import { getPublicReservationOrderingStatus as getReservationOrderingStatus, getScheduledOrderingStatus, type ReservationSchedule } from "@/utils/reservationOrdering";

export function useReservationOrdering(type: ReservationType, schedule?: ReservationSchedule) {
  const [status, setStatus] = useState<ReturnType<typeof getReservationOrderingStatus>>(() => schedule ? getScheduledOrderingStatus(type, schedule) : getReservationOrderingStatus(type));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      setStatus(schedule ? getScheduledOrderingStatus(type, schedule) : getReservationOrderingStatus(type));
      timer = setTimeout(refresh, 60_000 - Date.now() % 60_000);
    };
    refresh();
    return () => clearTimeout(timer);
  }, [type, schedule]);

  return status;
}
