import { publicReservationPages, reservationPagePaths } from "@/data/storeLocations";

export interface NavItem {
  label: string;
  href: string;
  children?: NavItem[];
}

export const leftNavItems: NavItem[] = [
  { label: "Specials", href: "/specials" },
  { label: "Holiday Meats", href: "/holiday-meats" },
   { label: "Steak 101", href: "/steak-101" },
  {
    label: "Instacart",
    //href: "/sandwiches",
    href: process.env.NEXT_PUBLIC_INSTACART_STORE_URL ?? "https://www.instacart.com/store/siesels-meats-and-deli/storefront",
    //children: [
    //  { label: "Sandwich Ordering", href: "/sandwiches" },
    //  { label: "Instacart", href: "/order/instacart" },
    //],
  },
  //{ label: "Cooking", href: "/cooking" },

];

export const rightNavItems: NavItem[] = [
  { label: "Events", href: "/events" },
  { label: "Locations", href: "/locations" },
  { label: "About", href: "/about" },
];

const reservationLabels = {
  turkey: "Turkey Reservations",
  "turkey-breast": "Turkey Breast Reservations",
  ham: "Ham Reservations",
  roast: "Roast Reservations",
  turducken: "Turduckens",
};

export const footerNavItems: NavItem[] = [
  { label: "Specials", href: "/specials" },
  ...publicReservationPages.map(type => ({ label: reservationLabels[type], href: reservationPagePaths[type] })),
  { label: "Party Platters", href: "/party-platters" },
  //{ label: "Order Sandwiches Online", href: "/sandwiches" },
  //{ label: "Gift Cards", href: "/gift-cards" },
  //{ label: "Cooking", href: "/cooking" },
  { label: "Steak 101", href: "/steak-101" },
  { label: "Events", href: "/events" },
  { label: "Locations", href: "/locations" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const socialLinks = [
  {
    label: "Instagram",
    href: "https://instagram.com/bestmeatssandiego",
    icon: "instagram" as const,
  },
  {
    label: "Facebook",
    href: "https://facebook.com/BestMeatsSanDiego",
    icon: "facebook" as const,
  },
];
