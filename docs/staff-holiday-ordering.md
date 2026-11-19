# Holiday ordering closure and staff pages

Public online ordering is closed for turkey, turkey breast, ham, and rib roast. `publicHolidayOrderingClosed` in `src/config/reservationAvailability.ts` controls the closure. All public reservation pages show the closure notice with both stores' addresses and click-to-call phone numbers. Their submission APIs reject orders, including requests that contain a forged staff flag. All five cards on `/holiday-meats` say **Call For Availability**. Turducken retains its existing call-only page.

Staff can use:

- `/staff/turkey-reservations`
- `/staff/turkey-breast-reservations`
- `/staff/ham-reservations`
- `/staff/roast-reservations`

Each page uses its existing ordering form, product options, pickup dates, order confirmations, and reservation reports. The authenticated navigation links between all four staff pages and preserves the selected pickup store.

## Password configuration

The existing `STAFF_TURKEY_PASSWORD` works for all four pages. No password change is required. Optionally configure `STAFF_HOLIDAY_PASSWORD` instead; when set, it takes precedence. Set server-only environment variables in Amplify before deployment; never use a `NEXT_PUBLIC_` prefix. The build writes encoded server-only runtime values to preserve special characters. Missing passwords keep staff access closed. No password is committed to source.

A correct password grants an eight-hour signed HttpOnly session with SameSite=Strict and Secure in production. Password rotation invalidates existing sessions. Staff can sign out from any staff page. Authentication protects both page access and submission endpoints; the page URL or a client-supplied staff flag cannot bypass it. Sign-in and staff checkout require same-origin POSTs. Password guessing is limited per server instance.

## Ordering behavior

Staff orders bypass the public closure and public ordering dates. **Normal stock limits remain enforced** in the forms, validation, and WooCommerce checkout. Staff ordering does not enable backorders, bypass inventory, or change product settings. Normal customer, phone, pickup-store, and pickup-date checks remain in place. Each staff reservation type has a separate cart cookie prefix, also separate from public carts.

Staff pages are omitted from the sitemap and marked noindex/nofollow. Robots rules exclude `/staff/` and `/api/staff/`; authentication protects access independently of those rules.

To reopen public online reservations, set `publicHolidayOrderingClosed` to `false` and deploy. Normal public ordering windows then apply. No backend plugin change is required for this closure or the staff pages.
