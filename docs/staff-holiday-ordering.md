# Staff ordering release checklist

Use [the staff dashboard](https://www.bestmeatssandiego.com/staff) and [WordPress](https://manage.bestmeatssandiego.com/wp-admin/). Run these checks on the live site after both deployments. Record the date, browser, account role, and pass or fail for each check. Never record passwords, cookies, authorization links, customer data or unredacted browser logs.

## Before testing

- [ ] Use three separate browser profiles. Use one for staff, one for a manager who can edit test users, and one fresh private window for the public. Two private tabs in one browser can share cookies.
- [ ] In WordPress, confirm **Siesel’s Order Staff** is active at version 1.4.0 or later. Use a dedicated test account with only the **Order Staff** role. Keep the manager account separate.
- [ ] Review WordPress Users for anyone assigned Order Staff, Shop Manager or Administrator. These roles also need permission to edit shop orders. Remove unnecessary access. Use individual logins and enable multifactor authentication where available.
- [ ] Keep the public window open throughout. Do not change live reservation windows or submit an order for routine access testing.

## 1. Check the public boundary

- [ ] In the public window, visit the [homepage](https://www.bestmeatssandiego.com/), [Holiday Meats](https://www.bestmeatssandiego.com/holiday-meats) and an open reservation. Check desktop and mobile menus. There should be no Staff link, employee name, staff banner or staff ordering links. Open public ordering forms are expected.
- [ ] Visit [the dashboard](https://www.bestmeatssandiego.com/staff), [ham](https://www.bestmeatssandiego.com/staff/ham-reservations?store=siesels-meats), [roast](https://www.bestmeatssandiego.com/staff/roast-reservations?store=iowa-meat-farms), [turkey](https://www.bestmeatssandiego.com/staff/turkey-reservations) and [turkey breast](https://www.bestmeatssandiego.com/staff/turkey-breast-reservations) directly. Each should show **Sign in with WordPress**. No staff cards, pickup dialog, customer form, inventory or employee data should appear.
- [ ] Open [session status](https://www.bestmeatssandiego.com/api/staff/session). Expect `{"authenticated":false}`. The public login screen and its web address are intentionally visible.
- [ ] With a customer or subscriber test account, try signing in. Expect a denial and no staff access. Sign out of WordPress before changing accounts.

## 2. Check staff access and separation

- [ ] Start at the staff ham link above. Enter credentials only at **manage.bestmeatssandiego.com** over HTTPS. Verify the employee name, ham page and Siesel’s pickup store after returning. No website shared password should be requested.
- [ ] Select Standing Rib Roast under the hero. Check the path begins with `/staff/`, the pickup store stays selected and there is no password prompt. Try all four types. Public ordering and pickup windows do not apply to staff. Verify that today and future pickup dates are allowed and inventory limits still apply.
- [ ] On the homepage, **Staff** should appear immediately before **Events**. Try it and Holiday Meats on desktop and mobile. Both should open the staff dashboard. Select a card, change stores and verify that switching types preserves the new store.
- [ ] With WordPress already signed in, use **Order Staff Start → Place Reservation**. Expect the staff hub without another password prompt. A browser that strips referral information may show the WordPress sign-in button first.
- [ ] Repeat with an authorized manager and administrator if available. Check the public window again while staff are signed in. No staff-only content should appear there, including after refresh or opening the same reservation URL.
- [ ] In the staff browser's Network panel, inspect the staff page and session status response headers. Expect private, non-cacheable responses. In browser cookie settings, verify the production staff cookie is Secure, HttpOnly, SameSite=Lax, host-only, and expires at the next Pacific midnight. Do not copy the value.

## 3. Check logout, expiry and revocation

- [ ] Open staff pages in two tabs. Use **Sign out** in one. Return to the other, press Back and refresh. A fresh request must show sign-in, and session status must be false. Visit WordPress admin to confirm it also asks for login. If WordPress sign-out fails, sign out there manually before leaving the device.
- [ ] Sign in again and log out directly from WordPress. Refresh the staff dashboard. Access should end. Repeat with the manager changing only the dedicated test account to Customer. The next protected request should be denied. An already rendered tab rechecks on focus and about once a minute while visible.
- [ ] Check expiry across midnight Pacific if practical. The website session should end even if WordPress remembers the account. A still-valid WordPress login can authorize a new session. Always explicitly sign out on shared devices.
- [ ] Remove or disable temporary accounts and sign out of every test profile. Close private windows.

## 4. Optional order verification

Only with manager approval, use a designated test item and store. A real submission can affect inventory, notifications and reports. Verify **Reservation taken by** shows the employee and ID in the WooCommerce order details. Confirm an ordinary customer order has no staff attribution. Follow the store’s normal process to reverse the test order and verify stock. Never use real customer information for the test.

## If a check fails

If an unauthorized user can read staff data or submit staff orders, stop staff ordering immediately. Have the hosting administrator block `/staff` and `/api/staff` including their subpaths, check shared caches and invalidate affected WordPress sessions. Record only the URL path, timestamp, role and redacted evidence. Do not restore shared-password access as a workaround. Recheck both signed-in and public profiles after remediation.
