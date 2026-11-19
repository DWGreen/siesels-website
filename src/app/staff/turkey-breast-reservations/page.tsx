import type { Metadata } from "next";
import StaffReservationPage, { type StaffPageParams } from "@/components/reservations/StaffReservationPage";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Staff Turkey Breast Reservations | Siesel's Meats", robots: { index: false, follow: false } };
export default function Page(props: StaffPageParams) { return StaffReservationPage({ ...props, type: "turkey-breast" }); }
