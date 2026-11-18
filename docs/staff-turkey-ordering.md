# Staff turkey ordering

Public whole-turkey reservations are marked sold out in `src/config/reservationAvailability.ts`. The public page does not load inventory or show an order form, and its API rejects submissions. Turkey breast, ham, and roast ordering are unchanged. WooCommerce stock is preserved for staff rather than globally setting the products out of stock.

Staff use `/staff/turkey-reservations`, select their pickup store, and use the same turkey form. Configure `STAFF_TURKEY_PASSWORD` in the server environment and in Amplify's environment variables before deploying. It must not use a `NEXT_PUBLIC_` prefix. Amplify's build writes an encoded server-only copy to its runtime environment so special characters are preserved. With no password configured, staff access remains closed. No password is committed to source.

The password grants an eight-hour signed HttpOnly session with SameSite=Strict (Secure in production). Changing the password invalidates existing sessions. Staff can sign out from the page. Staff page and submission API both require authentication; knowing the page URL or adding a staff flag to a public request grants no access. Sign-in and staff checkout require same-origin POSTs. Sign-in guessing is limited per server instance; use a hosting/WAF rate rule for a limit shared across all instances if needed.

Staff orders bypass the public sold-out flag and public ordering cutoff. They retain normal stock, store, customer, phone, and pickup-date validation, the standard reservation checkout, and the existing reports/confirmation flow. Staff and public carts use separate session cookies. Staff cannot order products without available stock or choose pickup dates outside the configured window.

The staff page is omitted from the sitemap and marked noindex/nofollow. Robots rules exclude `/staff/` and `/api/staff/`; authentication protects access independently of those rules.

To reopen public turkey ordering, change `publicTurkeyReservationsSoldOut` to `false` and deploy; normal public ordering dates then apply again.
