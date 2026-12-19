# Holiday Reservation Availability and Dates

Use **WooCommerce → Reservation Schedule** for each reservation type. Ordering times
are optional and use Pacific time. They apply only to the opening and closing
dates. For example, set Through to December 18 and Closes at to 4 PM to accept
orders until 3:59:59 PM that day. Leave the time blank to include the full date.
Each time requires a date. Pickup and report date ranges remain date-only.

WordPress ordering and pickup windows apply only to customers. Authenticated staff
can reserve all four types for today or a future pickup date. Only automated emails
require active public ordering. Authorized staff can send manual reports at any time.
The separate report pickup-date filter applies to both delivery methods. Closed public pages show both stores’ phone links.
The schedule endpoint returns optional `ordering.startTime` and `ordering.endTime`
in 24-hour `HH:mm` format. Deploy the website before saving timed schedules.

When the WordPress endpoint is absent, the fallback in `src/data/storeLocations.ts` configures
`turkey`, `turkey-breast`, `roast`, and `ham`.

- `publicReservationPages`: pages visible to customers. Turducken is a call-to-order page.
- `staffReservationPages`: authenticated reservation pages available to staff.
- `publicHolidayOrderingEnabled`: switch for online customer orders. Keep it off to show the closure message on public reservation pages while staff continue taking orders.
- `reservationOrderingWindows`: dates when customers can submit orders after the public switch is enabled.
- `reservationPickupWindows`: dates customers can choose for pickup.
- `staffReservationPickupWindow`: pickup dates staff can choose across all staff reservation forms. With both bounds unset, staff can select today or any future date.

Each entry has `startDate` and `endDate` in `YYYY-MM-DD` format. Both
boundaries are inclusive. Use `null` for an unbounded start or end.
Pickup dates cannot be earlier than today, even with an unbounded start.
Dates use the America/Los_Angeles timezone.

For example, an ordering window ending `2026-11-20` can have a pickup
window from `2026-11-23` through `2026-11-26`. Customers can reserve those
pickup dates while ordering is open, but cannot submit after November 20.

The pickup controls and API validation use the same pickup configuration.
Ordering banners and API submission gates use the ordering configuration.
Invalid or reversed windows reject the corresponding operation.

Set the public ordering and pickup windows before enabling public online orders. For local development, `NEXT_PUBLIC_LOCAL_HOLIDAY_ORDERING=true` previews ham and roast ordering in `next dev`.
