# API contract

This is the agreement between frontend and backend. **Backend sends exactly these shapes. Frontend expects exactly these shapes.**
If you need to change one, change this file first (in its own PR) and tell the other side.

- Base URL in development: `http://localhost:4000`
- Every URL below is also a constant in `shared/api-endpoints.js`. Use the constant, never the string.
- Logged-in requests send the header `Authorization: Bearer <token>` (`client/src/services/api.js` does this for you).
- Every error is `{ "error": "message" }` with a status code from `docs/CONVENTIONS.md`.
- Endpoints that aren't built yet answer `501 { "error": "Not implemented: ..." }`.

---

## Data shapes

These names are used in the tables below. All keys are camelCase. Dates are ISO strings (`"2026-11-01T10:00:00.000Z"`).

```js
User = {
  id: 7,
  fullName: "Sita Sharma",
  email: "sita@example.com",
  phone: "98XXXXXXXX",
  role: "buyer",                // ROLES
  isVerified: true,             // "Email verified" badge: finished the OTP step
  emailNotifications: true,     // also email notifications (switch in Account settings)
  createdAt: "2026-10-11T05:00:00.000Z"
}
// GET /api/admin/users also returns sellerVerifiedAt (date or null) and sellerVerifiedBy (admin's name or null)

ListingSummary = {             // used in lists and search results (smaller, faster)
  id: 12,
  title: "3BHK house in Budhanilkantha",
  type: "sale",                 // LISTING_TYPE
  price: 32500000,
  district: "Kathmandu",
  coverImageUrl: "https://...",
  photoUrls: ["https://...", ...], // the first photos, at most LIMITS.CARD_PHOTOS (5), for the listing card
  hasTour: true,
  sampleTour: false,            // true = a sample tour that comes with the website, not a scan of this home
  tourUrl: "https://.../tour.glb", // null until a scan is published
  bedrooms: 3,                  // null = not provided
  areaSqft: 2100,               // null = not provided. Local units: shared/area.js
  tourVerified: true,           // badge: the listing has a PUBLISHED scan (our team scanned it). Never for a sample tour
  sellerVerified: false,        // badge: an admin checked the seller's documents in person
  lat: 27.7654, lng: 85.3651
}

Listing = {                     // full details on the Listing screen
  ...ListingSummary,
  description: "...",
  address: "Ward 6, Budhanilkantha",
  bathrooms: 2,
  floors: 2,                    // 1-10 (FLOORS), default 1
  // Property facts, from the seller and unchecked. null = not provided (shared/property-facts.js)
  roadWidthFt: 13,              // feet, 1-200, one decimal at most
  roadType: "blacktopped",      // ROAD_TYPE
  waterSupply: ["municipal", "boring"], // WATER_SUPPLY, one or more
  facing: "south",              // FACING
  yearBuiltBs: 2075,            // Bikram Sambat, 1700 to this year
  carParking: 1, bikeParking: 0, // spaces, 0-50. 0 = none
  landAreaSqft: 1711,           // the whole plot, a whole number from 50 (areaSqft is the built-up area)
  furnishing: "semi_furnished", // FURNISHING
  amenities: ["kitchen", "garden"], // AMENITIES, one or more
  sampleFacts: false,           // true = invented facts of a sample listing: say so wherever they are shown
  status: "live",               // LISTING_STATUS
  lastConfirmedAt: "2026-12-20T05:00:00.000Z", // when the seller last said it is available. null: a sample, or not published yet
  tourLitUrl: null,             // a second file of the tour without painted light, for its time of day. null = none
  northOffsetDegrees: 40,       // which way the house stands: degrees clockwise, seen from above, from the model's -Z axis to north. null = not set
  images: ["https://...", "https://..."],
  seller: { id: 4, fullName: "Ram Thapa", verified: false, emailVerified: true },
  createdAt: "...",
}

ScanRequest = {
  id: 3,
  listingId: 12,
  listingTitle: "3BHK house in Budhanilkantha",
  sellerId: 4,
  preferredDate: "2026-11-01",
  scheduledFor: null,           // set by admin
  notes: "Gate code 1234",
  status: "pending",            // SCAN_STATUS
  createdAt: "...",
}

Booking = {
  id: 9,
  listingId: 12,
  userId: 7,
  kind: "viewing",              // BOOKING_KIND
  date: "2026-11-05",
  viewingTime: "afternoon",     // VIEWING_TIME (morning | midday | afternoon); null for stays and old viewings
  checkOut: null,               // only for kind "stay"
  message: "There will be three of us.",
  status: "requested",          // BOOKING_STATUS
  createdAt: "...",
  totalPrice: null,             // stays: nights x nightly price, fixed when booked; viewings: null
  paymentStatus: null,          // stays: PAYMENT_STATUS (unpaid | paid | refund_due | refunded)
  paidAt: null,
  listing: { id, title, type, district, price, coverImageUrl },  // so screens never show bare ids
  userFullName,  // who booked (for the seller)
}

Conversation = {
  id: 2,
  listing: { id: 12, title: "..." },
  tourVerified: true,           // badges for the listing in this chat
  sellerVerified: false,
  otherUser: { id: 4, fullName: "Ram Thapa", emailVerified: true, sellerVerified: false },  // sellerVerified only true for the verified seller
  lastMessage: { body: "See you then", createdAt: "..." },
  unreadCount: 1
}

Message = {
  id: 55,
  conversationId: 2,
  senderId: 7,
  body: "Is the price negotiable?",
  createdAt: "...",
}

NearbyPlace = {          // from OpenStreetMap, within NEARBY.RADIUS_METERS (1000 m)
  id: "node/1399507923", // the OpenStreetMap element (stable)
  category: "bus_stop",  // one of NEARBY_CATEGORY: school | health | pharmacy | bus_stop | worship | market | bank
  name: "Kamalpokhari Bus Stop",  // OSM English name, else local name, else e.g. "Bus stop"
  lat: 27.7101,
  lng: 85.3262,
  distanceMeters: 220    // straight line from the listing, rounded
}
```

---

## AUTH  ·  owner M4  ·  `server/src/modules/auth/`

| Constant | Method & path | Who can call | Request | Response |
|---|---|---|---|---|
| `API.AUTH.SIGNUP` | `POST /api/auth/signup` | public | `{ fullName, email, phone, password, role: "buyer" \| "seller" }` | `201 { userId, otpSentTo }` |
| `API.AUTH.VERIFY_OTP` | `POST /api/auth/verify-otp` | public | `{ userId, otp }` | `200 { token, user: User }` · wrong code `400` (says how many tries are left) · 5 wrong codes use the code up: `429`, ask for a new one |
| `API.AUTH.RESEND_OTP` | `POST /api/auth/resend-otp` | public | `{ userId }` | `200 { otpSentTo }` |
| `API.AUTH.LOGIN` | `POST /api/auth/login` | public | `{ email, password }` | `200 { token, user: User }` · `401` wrong email or password · `403 { error, userId }` email not verified |
| `API.AUTH.DEMO_LOGIN` | `POST /api/auth/demo-login` | public, only on a demo server | `{ role: "buyer" \| "seller" }` | `200 { token, user: User }` · `404` this server has no demo accounts (`DEMO_BUYER`, `DEMO_SELLER` in `server/.env`) |
| `API.AUTH.ME` | `GET /api/auth/me` | logged in | `-` | `200 { user: User }` |
| `API.AUTH.ME` | `PATCH /api/auth/me` | logged in | any of `{ fullName, phone, emailNotifications }`; a field left out stays the same (phone 10 digits, or `""` / `null` to remove it; `emailNotifications` true/false; email and role can't be changed) | `200 { user: User }` · `400` if nothing to change |
| `API.AUTH.CHANGE_PASSWORD` | `POST /api/auth/change-password` | logged in | `{ currentPassword, newPassword }` | `200 { token, user: User }` · `400` wrong current password. Every other device is logged out: keep the new token |
| `API.AUTH.FORGOT_PASSWORD` | `POST /api/auth/forgot-password` | public | `{ email }` | `200 { message }` always the same, whether or not the email has an account. Emails a reset code (at most one a minute) |
| `API.AUTH.RESET_PASSWORD` | `POST /api/auth/reset-password` | public | `{ email, otp, password }` | `200 { token, user: User }` logged in, email marked verified, every other device logged out · wrong code `400` / `429` like `VERIFY_OTP` |

Passwords need at least `LIMITS.PASSWORD_MIN_LENGTH` (8) characters. A token made before the
account's last password change answers `401` everywhere, including the chat socket.

## LISTINGS  ·  owner M4  ·  `server/src/modules/listings/`

| Constant | Method & path | Who can call | Request | Response |
|---|---|---|---|---|
| `API.LISTINGS.LIST` | `GET /api/listings` | public | `query: ?q, type, minPrice, maxPrice, district, minBedrooms, minArea (sq ft; homes that don't say are left out by both), minRoadWidth (feet), waterSupply (WATER_SUPPLY), facing (FACING), parking (PARKING_FILTER) (homes that don't say are left out by these four too), verifiedSeller (true = verified sellers only), sort (LISTING_SORT, default newest), page` | `200 { items: ListingSummary[], page, total, understood? }` · `q` is read as words (`shared/search-words.js`): places, kinds of homes, bedrooms, prices, English or Nepali, with small typing mistakes; best match first unless `sort` says otherwise. With `q` there is `understood: { corrected: [{ from, to }], loose (true = nothing fits everything, these come closest), otherTypes: [{ type, total }] (nothing of the chosen type, but of these) }` · with `total: 0` there is also `closest: { items: ListingSummary[] (LIMITS.CLOSEST), related }`, the live homes that come closest (`listings/closest.js`); `related: false` = they have nothing in common with the search |
| `API.LISTINGS.BY_IDS` | `GET /api/listings/by-ids` | public | `query: ?ids=7,3,12`, at most `LIMITS.RECENT_HOMES` (8) | `200 { items: ListingSummary[] }` in this order, live homes only · `400` without ids or with too many |
| `API.LISTINGS.SUGGEST` | `GET /api/listings/suggest` | public | `query: ?q=what is typed so far` (empty: the districts with homes) | `200 { items: Suggestion[] }`, at most 7. `{ kind: "district", label, total }`, `{ kind: "area", label, district, total }` or `{ kind: "home", label, district, id }` |
| `API.LISTINGS.SIMILAR` | `GET /api/listings/:id/similar` | public | `-` | `200 { items: ListingSummary[] }` at most `LIMITS.SIMILAR` (4): the same type first, then the district, then the closest price · `404` like `ONE` |
| `API.LISTINGS.COMPARE` | `GET /api/listings/compare` | public | `query: ?ids=1,2,3 (max 3)` | `200 { items: Listing[] }` |
| `API.LISTINGS.MINE` | `GET /api/listings/mine` | seller | `-` | `200 { items: MyListing[] }` every status, newest first. `MyListing` = `ListingSummary` + `status`, `createdAt`, `imagesCount`, `scanStatus` (latest request or `null`), `pendingBookings`, `saves`, `lastConfirmedAt`, `hidesAt` (the day it leaves the search if the seller does not answer; `null` while nobody is asking) |
| `API.LISTINGS.ONE` | `GET /api/listings/:id` | public | `-` | `200 { listing: Listing, interest: { views, saves, visits } }` · `interest`: see STATS · `unconfirmed`, `paused` and `closed` homes can be opened too, but not booked. Drafts, homes waiting for a scan and `archived` ones answer `404` except to their seller and admins (send the token if you have one) |
| `API.LISTINGS.CREATE` | `POST /api/listings` | seller | `{ title, description, type, price, district, address, lat, lng, bedrooms, bathrooms, areaSqft, floors?, roadWidthFt?, roadType?, waterSupply?, facing?, yearBuiltBs?, carParking?, bikeParking?, landAreaSqft?, furnishing?, amenities? }` (floors 1-10, default 1). A wrong fact answers `400 "<field>: <message>"` | `201 { listing: Listing }` |
| `API.LISTINGS.UPLOAD_IMAGES` | `POST /api/listings/:id/images` | owner seller | `multipart/form-data: images (1 to 10 .jpg/.png, max 5 MB each)` | `200 { images: string[] }` |
| `API.LISTINGS.UPDATE` | `PATCH /api/listings/:id` | owner seller | `any CREATE fields`; `null` (or `[]` for `waterSupply` and `amenities`) clears a property fact. Changing a fact sets `sampleFacts` to `false` | `200 { listing: Listing }` |

## SCANS  ·  owner M5  ·  `server/src/modules/scans/`

| Constant | Method & path | Who can call | Request | Response |
|---|---|---|---|---|
| `API.SCANS.CREATE` | `POST /api/scan-requests` | seller | `{ listingId, preferredDate, notes }` | `201 { scanRequest: ScanRequest }` |
| `API.SCANS.MINE` | `GET /api/scan-requests/mine` | seller | `-` | `200 { items: ScanRequest[] }` |
| `API.SCANS.UPDATE_STATUS` | `PATCH /api/scan-requests/:id/status` | admin | `{ status, scheduledFor? }` | `200 { scanRequest: ScanRequest }` |
| `API.SCANS.UPLOAD_TOUR` | `POST /api/scan-requests/:id/tour` | admin | `multipart/form-data: file (.glb)` | `200 { tourUrl }`. Clears `tourLitUrl` and `northOffsetDegrees`: they belonged to the old model |
| `API.SCANS.UPLOAD_LIT_TOUR` | `POST /api/scan-requests/:id/tour/lit` | admin | `multipart/form-data: file (.glb)` | `200 { tourLitUrl }` · `400` if the request's tour is not published yet |

## BOOKINGS  ·  owner M5  ·  `server/src/modules/bookings/`

| Constant | Method & path | Who can call | Request | Response |
|---|---|---|---|---|
| `API.BOOKINGS.CREATE` | `POST /api/bookings` | logged in | `{ listingId, kind: "viewing" \| "stay", date, viewingTime (a viewing needs it), checkOut (a stay needs it), message }` | `201 { booking: Booking }` · `409` the home is `unconfirmed`, `paused` or `closed` |
| `API.BOOKINGS.MINE` | `GET /api/bookings/mine` | logged in | `query: ?as=seller (bookings on my listings instead of bookings I made)` | `200 { items: Booking[] }` |
| `API.BOOKINGS.UPDATE_STATUS` | `PATCH /api/bookings/:id/status` | listing owner | `{ status }` | `200 { booking: Booking }` |
| `API.LISTINGS.AVAILABILITY` | `GET /api/listings/:id/availability` | anyone (same visibility as `GET /api/listings/:id`) | `query: ?from=YYYY-MM-DD&to=YYYY-MM-DD` (both optional) | `200 { from, to, blocked: [{ start, end }] }` · `400` not a short stay, bad dates or range too long · `404` listing can't be seen |

**Availability** (short stays only, lives in the bookings module):

- Default range: today to `AVAILABILITY.DEFAULT_MONTHS` (6) months ahead. At most `AVAILABILITY.MAX_MONTHS` (12) months per request. `to` is exclusive.
- `blocked` comes from stays with status in `AVAILABILITY.BLOCKING_STATUSES` (`requested`, `confirmed`). Nights `start` … `end - 1` are taken. `end` is the check-out day, which is free for a new check-in.
- Touching or overlapping stays are merged into one range. **Only dates are returned**: no booking ids, guests, statuses or messages.
- The calendar is a guide. `POST /api/bookings` still decides: it returns `409` for a stay that overlaps a **confirmed** one. Two guests may both *request* the same nights, and the owner confirms one; confirming the second then returns `409`.

## CHAT  ·  owner M5  ·  `server/src/modules/chat/`

| Constant | Method & path | Who can call | Request | Response |
|---|---|---|---|---|
| `API.CHAT.CONVERSATIONS` | `GET /api/chat/conversations` | logged in | `-` | `200 { items: Conversation[] }` |
| `API.CHAT.START` | `POST /api/chat/conversations` | logged in | `{ listingId }` | `201 { conversation: Conversation }` · for `live` and `unconfirmed` homes |
| `API.CHAT.MESSAGES` | `GET /api/chat/conversations/:id/messages` | participant | `query: ?before (for older pages)` | `200 { items: Message[] }` |

## ADMIN  ·  owner M5  ·  `server/src/modules/admin/`

| Constant | Method & path | Who can call | Request | Response |
|---|---|---|---|---|
| `API.ADMIN.STATS` | `GET /api/admin/stats` | admin | `-` | `200 { listings, users, pendingScans, bookingsThisWeek }` |
| `API.ADMIN.SCAN_QUEUE` | `GET /api/admin/scan-requests` | admin | `query: ?status` | `200 { items: ScanRequest[] }` · each item also has `sellerFullName` (for the dashboard's seller column) |
| `API.ADMIN.USERS` | `GET /api/admin/users` | admin | `query: ?role` | `200 { items: User[] }` (with `sellerVerifiedAt`, `sellerVerifiedBy`) |
| `API.ADMIN.VERIFY_SELLER` | `PATCH /api/admin/users/:id/verify-seller` | admin | `-` | `200 { userId, sellerVerified: true, sellerVerifiedAt }` · `400` not a seller · `404` unknown user. Verifying again keeps the first date |
| `API.ADMIN.UNVERIFY_SELLER` | `PATCH /api/admin/users/:id/unverify-seller` | admin | `-` | `200 { userId, sellerVerified: false, sellerVerifiedAt: null }` · same errors |
| `API.ADMIN.INSIGHTS` | `GET /api/admin/insights` | admin | `-` | `200 { listingsByDistrict: [{ district, total, live }], listingsByType: [{ type, count, avgPrice }], listingsByStatus: [{ status, count }], weekly: [{ weekStart, signups, bookings, listings }] (last 8 weeks, oldest first), scanFunnel: [{ status, count }], bookingsByStatus: [{ status, count }], topListings: [{ id, title, district, type, saves, bookings, chats }] (top 5 live), totals: { withTour, unverifiedUsers, messagesThisWeek, saves } }` |
| `API.ADMIN.BOOKINGS` | `GET /api/admin/bookings` | admin | `query: ?status` | `200 { items: Booking[] }` newest first, max 200; each also has `sellerFullName` |
| `API.ADMIN.LISTINGS` | `GET /api/admin/listings` | admin | `query: ?filter=unconfirmed \| off_market \| all` (`ADMIN_LISTING_FILTER`, default `all`) | `200 { items: [{ id, title, type, status, district, isSample, sellerFullName, sellerEmail, sellerPhone, lastConfirmedAt, lastReminderAt }] }` longest ago first, max 200 |

---


## SAVED  ·  `server/src/modules/saved/`

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.SAVED.LIST` | `GET /api/saved` | logged in | `-` | `200 { items: ListingSummary[] }` newest saved first, live listings only |
| `API.SAVED.IDS` | `GET /api/saved/ids` | logged in | `-` | `200 { ids: number[] }` (to fill the hearts) |
| `API.SAVED.ADD` | `POST /api/saved` | logged in | `{ listingId }` | `201 { listingId }` · live listings only (else `404`) · saving twice is fine |
| `API.SAVED.REMOVE` | `DELETE /api/saved/:listingId` | logged in | `-` | `200 { listingId }` |

## SAVED SEARCHES  ·  `server/src/modules/saved-searches/`

"Save search" on the Search page. When a new home goes live (its 3D tour is published) and matches, the person gets a `saved_search_match` notification, if alerts are on for that search.

```js
SavedSearch = {
  id: 4,
  name: "Pokhara flats",
  filters: { type: "rent", district: "Kaski", maxPrice: 30000 },  // only the filters that are set
  alerts: true,       // notify me about new homes
  matches: 3,         // live homes that match right now
  createdAt: "..."
}
```

`filters` are read exactly like the `GET /api/listings` query (`readSearchFilters` in `shared/search-filters.js`): `q, type, district, minPrice, maxPrice, minBedrooms, minArea, minRoadWidth, waterSupply, facing, parking, verifiedSeller`. Empty values are dropped, numbers may be sent as text, `verifiedSeller: false` means "any". Open one with `/search?` + `searchFiltersToQuery(filters)`.

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.SAVED_SEARCHES.LIST` | `GET /api/saved-searches` | logged in | `-` | `200 { items: SavedSearch[] }` newest first |
| `API.SAVED_SEARCHES.CREATE` | `POST /api/saved-searches` | logged in | `{ name, filters, alerts? = true }` | `201 { savedSearch }` · `400` with no filter set, a bad filter, an empty or too long name (`SAVED_SEARCHES.NAME_MAX_LENGTH` 60) or after `SAVED_SEARCHES.MAX_PER_USER` (20) · `409` if the same filters are already saved |
| `API.SAVED_SEARCHES.UPDATE` | `PATCH /api/saved-searches/:id` | owner | `{ name?, alerts? }` (filters can't change) | `200 { savedSearch }` · `404` if it isn't yours |
| `API.SAVED_SEARCHES.REMOVE` | `DELETE /api/saved-searches/:id` | owner | `-` | `200 { id }` · `404` if it isn't yours |

- One alert per person per new home, even if several of their searches match, and never again for the same home (`saved_search_alerts`). Sellers aren't alerted about their own homes.
- The keywords filter `q` is at most `SAVED_SEARCHES.QUERY_MAX_LENGTH` (100) characters, for normal searches too.

## NOTIFICATIONS  ·  `server/src/modules/notifications/`

The bell in the navbar. The server makes them; nobody can create one through the API.

```js
Notification = {
  id: 31,
  kind: "booking_requested",     // NOTIFICATION_KIND
  title: "New booking request: Sunny Flat in Baneshwor",
  body: "Hari Buyer asked for a viewing on 1 Mar 2027. Confirm or decline it.",
  link: "/sell/scan-request?view=requests",  // website path to open, or null
  read: false,
  createdAt: "2026-12-12T09:00:00.000Z"
}
```

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.NOTIFICATIONS.LIST` | `GET /api/notifications` | logged in | `-` | `200 { notifications: Notification[], unread }` newest first, at most `NOTIFICATIONS.LIST_SIZE` (30); `unread` counts all of them |
| `API.NOTIFICATIONS.READ_ONE` | `POST /api/notifications/:id/read` | logged in | `-` | `200 { notification }` · `404` if it isn't yours |
| `API.NOTIFICATIONS.READ_ALL` | `POST /api/notifications/read-all` | logged in | `-` | `200 { unread: 0 }` |

Who gets what:

| Event | Kind | To |
|---|---|---|
| Booking made | `booking_requested` | listing owner |
| Booking confirmed / declined | `booking_confirmed` / `booking_declined` | person who booked |
| Booking cancelled | `booking_cancelled` | listing owner |
| Scan scheduled (or moved), scanned, cancelled | `scan_scheduled`, `scan_scanned`, `scan_cancelled` | seller |
| 3D tour uploaded | `tour_published` | seller |
| Seller verified (first time only) | `seller_verified` | seller |
| Admin hid a reported listing | `listing_hidden` | seller |
| Admin handled a report (dismissed or hid) | `report_resolved` | person who reported |
| Guest paid for a stay | `booking_paid` | host |
| Admin marked a cancelled stay refunded | `refund_sent` | guest |
| A new home went live that matches a saved search (alerts on) | `saved_search_match` | person who saved the search |
| A home was not confirmed for 25 and 30 days | `availability_reminder` | seller |
| A home left the search after 35 days without an answer | `listing_unconfirmed` | seller |

- **Email:** each notification is also emailed if the user has `emailNotifications` on (the default). Without SMTP set up, development prints `[NOTIFY email] <email> -> <title>` instead.
- **Chat messages** are not in the bell (Messages has its own badge). They are emailed only when the person doesn't have the Chat page open, it's the first unread message from that sender, and they haven't read the chat in the last `NOTIFICATIONS.MESSAGE_EMAIL_IDLE_MINUTES` (15).
- Notifying never fails the action that caused it: errors are logged and the booking/scan change still goes through.

## PAYMENTS (Khalti, eSewa)  ·  `server/src/modules/payments/`

Short stays are paid **after** the host confirms, so a declined request never needs a refund.
Viewings are free.

**Flow:** guest books a stay (`paymentStatus: "unpaid"`) → host confirms → guest presses Pay on
My bookings → `START` → the browser goes to Khalti / eSewa → the gateway sends it back to
`/payment/khalti` or `/payment/esewa` (website page `ROUTES.PAYMENT_RETURN`) → that page calls
`VERIFY` → the server asks the gateway itself and marks the stay `paid`.

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.PAYMENTS.START` | `POST /api/bookings/:id/pay` | the guest | `{ provider: "khalti" \| "esewa" }` | Khalti: `200 { provider, amount, redirectUrl }` (send the browser there) · eSewa: `200 { provider, amount, form: { action, fields } }` (POST these fields to `action`) · `400` not a confirmed stay / viewing · `403` not yours · `409` already paid · `503` gateway not set up |
| `API.PAYMENTS.VERIFY` | `POST /api/payments/verify` | the guest | Khalti: `{ provider, pidx }` (from the return URL) · eSewa: `{ provider, data }` (its `?data=`) | `200 { result: "paid" \| "pending" \| "failed", booking }` · `400` eSewa data not signed by eSewa · `403` not your payment · `404` unknown · `502` gateway didn't answer |
| `API.PAYMENTS.MARK_REFUNDED` | `POST /api/admin/bookings/:id/refunded` | admin | `-` | `200 { booking }` · `400` no refund waiting |

- **Trust:** only the gateway's own answer marks a stay paid. Khalti: `epayment/lookup` must say
  `Completed` with exactly our amount (in paisa). eSewa: the `?data=` signature must check out
  (HMAC-SHA256 with the merchant secret) **and** the status API must say `COMPLETE` for our amount.
- `VERIFY` is safe to repeat (refresh, two tabs). A booking can have only one completed payment;
  if a guest somehow pays twice, the server logs `... was already paid: refund it`.
- **Cancel a paid stay** (`BOOKINGS.UPDATE_STATUS` → `cancelled`): `paymentStatus` becomes
  `refund_due`. The admin sends the money back in the Khalti / eSewa merchant dashboard, then
  presses "Mark refunded" (`MARK_REFUNDED`), which tells the guest.
- **Keys:** `server/.env` (`KHALTI_SECRET_KEY`, `ESEWA_PRODUCT_CODE`, `ESEWA_SECRET_KEY`, …, see
  `.env.example`). Not set → outside production the public **sandbox** merchants are used (no
  real money); in production that gateway answers `503` until keys are set.

## REPORTS  ·  `server/src/modules/reports/`

"Report this listing" on the Listing page, and the Reports section of the admin dashboard.

```js
Report = {
  id: 4,
  reason: "fake",                 // REPORT_REASON (labels: REPORT_REASON_LABEL)
  details: "Asked for a deposit before any viewing",   // or null
  status: "open",                 // REPORT_STATUS: open | dismissed | actioned
  createdAt: "2026-12-12T09:00:00.000Z",
  resolvedAt: null,
  resolvedBy: null,               // admin's name once handled
  listing: { id: 12, title: "...", status: "live", sellerId: 3, sellerFullName: "Ram Thapa" },
  reporter: { id: 7, fullName: "Gita Rai", email: "gita@example.com" },
  openReportsOnListing: 2         // open reports on the same listing (this one included)
}
```

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.REPORTS.CREATE` | `POST /api/listings/:id/report` | logged in | `{ reason, details? }` (details required for `other`, max `REPORTS.DETAILS_MAX_LENGTH` = 1000) | `201 { report }` · `400` own listing or bad input · `404` not live · `409` you already have an open report on it · `429` more than `REPORTS.PER_DAY` (10) in 24 h |
| `API.REPORTS.LIST` | `GET /api/admin/reports?status=open\|resolved` | admin | `-` | `200 { items: Report[] }` open: oldest first · resolved: newest first (max 200) |
| `API.REPORTS.RESOLVE` | `PATCH /api/admin/reports/:id` | admin | `{ action: "dismiss" \| "hide" }` | `200 { report, closed }` · `400` already handled |

- **dismiss:** only this report is closed; the listing stays up.
- **hide:** the listing becomes `archived` and **every** open report on it is closed as `actioned` (`closed` says how many). The seller gets `listing_hidden`.
- Each person whose report is closed gets `report_resolved`. The seller never sees who reported.

## CONTACT  ·  `server/src/modules/contact/`

The Contact page, and "Contact messages" in the admin dashboard. Admins answer from their own email program.

```js
ContactMessage = {
  id: 3,
  userId: null,                   // set when the person was logged in
  fullName: "Sita Rai",
  email: "sita@example.com",
  topic: "tour",                  // CONTACT_TOPIC (labels: CONTACT_TOPIC_LABEL)
  message: "The tour does not open on my phone.",
  createdAt: "2026-12-26T12:00:00.000Z",
  answeredAt: null,               // null = waiting for an answer
  answeredBy: null                // admin's name
}
```

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.CONTACT.SEND` | `POST /api/contact` | anyone | `{ fullName, email, topic, message }` (message max `CONTACT.MESSAGE_MAX_LENGTH` = 2000) | `201 { sent: true }` · `400` something missing or wrong · `429` more than `CONTACT.PER_HOUR` (10) tries from one visitor in an hour |
| `API.CONTACT.LIST` | `GET /api/admin/messages?status=waiting\|answered` | admin | `-` | `200 { items: ContactMessage[] }` waiting: oldest first · answered: newest first (max 100) |
| `API.CONTACT.ANSWERED` | `PATCH /api/admin/messages/:id` | admin | `-` | `200 { message }` · a second time changes nothing · `404` |

## NEARBY  ·  `server/src/modules/nearby/`

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.LISTINGS.NEARBY` | `GET /api/listings/:id/nearby` | anyone (same visibility as `GET /api/listings/:id`: live, or the seller's own / admin) | `-` | `200 { items: NearbyPlace[], message: string \| null }` nearest first, at most `NEARBY.MAX_PER_CATEGORY` (10) per category · `404` if the listing can't be seen |

- The **server** asks the OpenStreetMap Overpass API (never the browser). Servers in `OVERPASS_URLS`
  (optional env, comma-separated) are tried one after another within `NEARBY.TIMEOUT_MS` (20 s) in total.
  Default list: overpass-api.de, the mail.ru mirror, overpass.kumi.systems, overpass.private.coffee.
- Overpass often answers `200 OK` when it actually failed (a JSON `error` such as a rate-limit ban, an
  HTML "runtime error" page, or a `remark` with a runtime error). Those count as a **failure** and the
  next server is tried. Only a JSON answer with an `elements` list counts as a result.
- Results are cached in server memory per listing (and location) for `NEARBY.CACHE_HOURS` (24 h).
  A failed lookup is cached for `NEARBY.FAILED_CACHE_MINUTES` (10 min) so a slow Overpass isn't hammered.
- Overpass down or slow is **not** an error: `200 { items: [], message: "Nearby places are unavailable right now..." }`.
- Listing without `lat`/`lng`: `200 { items: [], message: "This home has no map location yet." }`.
- The cache lives in memory: it empties when the server restarts and isn't shared between server instances.

## STATS  ·  `server/src/modules/stats/`

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.LISTINGS.RECORD_VIEW` | `POST /api/listings/:id/views` | anyone | `{ kind: "page" \| "tour", sessionKey? }`. `sessionKey` is required when not logged in (8-64 letters, digits, `-`, `_`) | `200 { counted: boolean }` · `404` listing not public |
| `API.LISTINGS.MINE_STATS` | `GET /api/listings/mine/stats` | seller | `-` | `200 { windowDays: 30, days: string[], items: ListingStats[] }` |

- **Counting:** each person counts once a day (Nepal time) per listing and kind. Logged-in viewers are counted by user id, others by `sessionKey` (a random id the browser keeps in `localStorage`). Someone who logs in later in the same browser stays one person. `counted: false` means it was a repeat, or a view that never counts.
- Requests arriving at the same moment (double click, React StrictMode) are serialised with a Postgres advisory lock, so only one is counted.
- Never counted: the listing's owner, admins, known bots (`server/src/utils/bots.js`, by User-Agent) and homes that are not `live`.
- The website sends `page` when the Listing page opens and `tour` when the Tour page opens.

```js
ListingStats = {
  listingId: 7, title: "Heritage homestay", status: "live", hasTour: true,
  last30Days: Numbers,   // created in the last STATS.WINDOW_DAYS days
  allTime: Numbers,
  // one number per entry in `days`, oldest first. They add up to last30Days
  daily: { pageViews: [0, 0, 1, ..., 4], tourOpens: [...], saves: [...], bookings: [...] }
}
Numbers = {
  pageViews: 5, tourOpens: 2,
  saves: 0,      // homes saved right now (removing a save removes it from the count)
  chats: 1,      // conversations started
  bookings: { requested: 1, confirmed: 0, declined: 0, cancelled: 3 }   // by created_at
}
// days: the last 30 calendar days in STATS.TIME_ZONE (Asia/Kathmandu), "YYYY-MM-DD", oldest first.
// Tour open rate = tourOpens / pageViews (worked out in the browser). It can pass 100%,
// because a tour can be opened straight from a shared link.
```

**Interest** (`interest` in `GET /api/listings/:id`, shown to everyone):

- `views`: different people who opened the page or the tour in the last `INTEREST.VIEW_DAYS` (7) days.
- `saves`: people who have the home saved now.
- `visits`: visits or stays asked for in the last `INTEREST.VISIT_DAYS` (30) days, without cancelled ones; one per person and day.
- The seller and admins are left out. A number under `INTEREST.MIN_SHOWN` (3) is `null`: the server never sends it.
- Totals only. No names, ids or times.

## STILL AVAILABLE  ·  `server/src/modules/still-available/`

Sellers confirm now and then that a home is still available. All numbers are in `STILL_AVAILABLE`.

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.STILL_AVAILABLE.ANSWER` | `PATCH /api/listings/:id/still-available` | owner seller | `{ answer: "available" \| "closed" \| "paused" }` | `200 { listingId, status, lastConfirmedAt }` · `409` hidden by an admin, or not published yet |
| `API.STILL_AVAILABLE.LINK_CHECK` | `POST /api/still-available/check` | anyone with a link from an email | `{ token }` | `200 { listing: { id, title, type, status } }`, **changes nothing** · `400` not a valid link · `410` expired or already answered |
| `API.STILL_AVAILABLE.LINK_ANSWER` | `POST /api/still-available/answer` | anyone with a link from an email | `{ token, answer }` | like `ANSWER` · `400` and `410` like `LINK_CHECK` |

- **Days since `lastConfirmedAt`:** 25 first reminder, 30 second reminder, 35 the listing becomes `unconfirmed` and leaves the search. Nothing is deleted. `available` makes it `live` again and the days start from zero.
- The check runs when the server starts and every hour (`still-available.job.js`). Each reminder is written into `availability_reminders` before it is sent and can exist only once, so running the check twice, or on two servers, sends nothing twice. If the server stops exactly in between, that one email is lost; the dashboard still asks.
- After a long time without the server, the steps come at least 4 days apart (`MIN_DAYS_BETWEEN`), so no home is hidden without two reminders.
- **The link in the email** opens the website page `/still-available`, which asks first and saves only after "Confirm answer". The token is a JWT signed with `JWT_SECRET`, works for 14 days and once. Any answer, also one on the dashboard, closes every open link of that home. It can't be used to log in.
- Sample listings (`listings.is_sample`) are never asked about and never hidden.

## SHARE (link previews)  ·  `server/src/modules/share/`

Not under `/api`: these return **HTML**, not JSON. Paths are in `shared/api-endpoints.js` (`SHARE`).

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `SHARE.LISTING` | `GET /share/listings/:id` | anyone | `query: ?view=tour` (optional: open the 3D tour), `&time=morning \| evening \| night` (optional: the tour's time of day, `TOUR_TIME`) | `200 text/html`: Open Graph + Twitter tags, then a redirect to the website · `404 text/html` if the listing doesn't exist or isn't **live** |

- **Why it exists:** WhatsApp, Viber, Messenger and Facebook read a link's tags *without running JavaScript*, so the React app can't give each listing its own preview. The website's Share buttons link here instead of to the React page.
- **Tags:** `og:title` (listing title, `· 3D tour` for `?view=tour`), `og:description` (type · district · price), `og:image` (first photo as an absolute URL), `og:url` (this share link), `og:site_name`, `twitter:card` etc. Every value is HTML-escaped.
- **Redirect:** people are sent to `CLIENT_URL/listings/:id` (or `/listings/:id/tour`) with a meta refresh plus `location.replace`. Link-preview robots (matched by User-Agent: `facebookexternalhit`, `WhatsApp`, `Viber`, …) get the same tags **without** the redirect, because Facebook follows meta refreshes and would then read the React app's generic tags. The response has `Vary: User-Agent`.
- **Config** (`server/src/config/env.js`): `CLIENT_URL` = the website (where people are sent). `PUBLIC_SERVER_URL` = this API server's public address, used for `og:image` / `og:url`. Both default to localhost.
- Previews only appear once the site is on a **public https URL**: chat apps can't fetch `localhost`.

## WALKING  ·  `server/src/modules/walking/`

| Constant | Method + URL | Who | Send | Get back |
|---|---|---|---|---|
| `API.LISTINGS.WALKING_ROUTE` | `GET /api/listings/:id/route` | anyone (same visibility as `GET /api/listings/:id`) · **rate limited** | `query: ?lat=&lng=` (the destination) | `200 { distanceMeters, durationMinutes, coordinates: [[lat, lng], ...], approximate }` |

- **Destination:** `lat` 26.3–30.5 and `lng` 80–88.3 (roughly Nepal, `WALKING_ROUTE.BOUNDS`), and at most 20 km from the listing. Otherwise `400`.
- **Other errors:** `400` if the listing has no map location. `404` if the listing can't be seen (drafts, for strangers). `429` with `Retry-After` after `WALKING_ROUTE.RATE_LIMIT_PER_MINUTE` (30) requests per minute from one IP.
- **Routing:** the **server** asks an OSRM server with a foot profile, `env.ROUTING_URL` (default `https://routing.openstreetmap.de/routed-foot`), with `/route/v1/foot/{lng1},{lat1};{lng2},{lat2}?overview=full&geometries=geojson`. Coordinates come back as `[lat, lng]` (ready for Leaflet).
- **Walking time:** the router's own duration; if it's missing, distance ÷ 80 m per minute (at least 1 minute).
- **Router failure** (down, slow past `WALKING_ROUTE.TIMEOUT_MS` = 8 s, no route) is **not** an error: `200` with a straight line and `approximate: true`. The website then shows "approx.".
- **Cache:** each listing + destination is cached in server memory for 24 h, and a failure for 10 min. The limiter and the cache are per server process and empty on restart.
- **Behind a proxy** (Render, nginx), set `app.set("trust proxy", 1)` so the rate limit sees each visitor's real IP.

## Live chat (Socket.IO)

Connect to the same server URL. Event names are in `shared/socket-events.js`.

| Constant | Direction | Payload |
|---|---|---|
| `SOCKET_EVENTS.JOIN_CONVERSATION` | client → server | `{ conversationId }`: listen to it. Its messages stay unread |
| `SOCKET_EVENTS.READ_CONVERSATION` | client → server | `{ conversationId }`: the user has it open, so what came so far is read |
| `SOCKET_EVENTS.SEND_MESSAGE` | client → server | `{ conversationId, body }` |
| `SOCKET_EVENTS.NEW_MESSAGE` | server → client | `Message` |
| `SOCKET_EVENTS.TYPING` | both | `{ conversationId, userId }` |
| `SOCKET_EVENTS.ERROR` | server → client | `{ error }` |

## Walk through together (Socket.IO)

Two people in the same 3D tour at the same time. Connect to the namespace `TOGETHER_NAMESPACE`
(`/together`). No login: the code in the link is the key. Nothing is saved, a walk lives in the memory
of the server until both have left, at most two hours. Events and limits: `shared/socket-events.js`.

| Event | Direction | Payload |
| --- | --- | --- |
| `TOGETHER_EVENTS.START` | client → server | `{ listingId, name, time }` → `{ code, listingId, you, people, time }` or `{ error }` |
| `TOGETHER_EVENTS.JOIN` | client → server | `{ code, name }` → the same answer |
| `TOGETHER_EVENTS.PEOPLE` | server → client | `{ people: [{ id, name }] }` |
| `TOGETHER_EVENTS.POSE` | both | `{ p, d, mode, spot }`: where one stands and looks, about 8 times a second |
| `TOGETHER_EVENTS.TIME` | both | `{ time }`: the time of day, the same for both |
| `TOGETHER_EVENTS.POINT` | both | `{ p }`: a place one shows the other |
| `TOGETHER_EVENTS.MESSAGE` | both | `{ text }` → `{ from, name, text }` |
| `TOGETHER_EVENTS.LEAVE` | client → server | |

---

## Changelog

Add a line whenever this contract changes, so the other side knows to update.

| Date | Who | Change |
|---|---|---|
| 2026-10-11 | M1 | First version |
| 2026-11-22 | M1 | Added `API.LISTINGS.UPLOAD_IMAGES` (listing photos) and `?as=seller` on `API.BOOKINGS.MINE`; documented the login 401/403 errors |
| 2026-11-27 | M1 | Added `API.LISTINGS.WALKING_ROUTE` (walking route to a place, rate limited) and `id` on `NearbyPlace` |
| 2026-11-26 | M1 | Added `API.LISTINGS.NEARBY` (nearby places from OpenStreetMap) and the `NearbyPlace` shape |
| 2026-11-26 | M1 | Added `API.LISTINGS.AVAILABILITY` (blocked dates for the short-stay calendar) |
| 2026-11-26 | M1 | Added `API.LISTINGS.RECORD_VIEW` and `API.LISTINGS.MINE_STATS` (seller stats) |
| 2026-11-26 | M1 | Trust badges: `tourVerified` / `sellerVerified` on listings and conversations, `?verifiedSeller` search filter, `API.ADMIN.VERIFY_SELLER` / `UNVERIFY_SELLER` |
| 2026-11-26 | M1 | Added `SHARE.LISTING` (`GET /share/listings/:id`, HTML link-preview page) and the `PUBLIC_SERVER_URL` env setting |
| 2026-11-27 | M1 | `areaSqft` on ListingSummary, `floors` on Listing (create/update too), `?minArea` search filter. Area units (ropani-aana, bigha-kattha-dhur) are worked out from sq ft with `shared/area.js`; the API stays in sq ft |
| 2026-12-12 | M1 | Forgot password (`API.AUTH.FORGOT_PASSWORD`, `RESET_PASSWORD`), account settings (`PATCH API.AUTH.ME`, `API.AUTH.CHANGE_PASSWORD`). Changing or resetting a password logs out other devices |
| 2026-12-12 | M1 | Notifications (`API.NOTIFICATIONS.*`, `Notification` shape), `emailNotifications` on `User`; `PATCH API.AUTH.ME` now takes any of its fields |
| 2026-12-12 | M1 | Listing reports (`API.REPORTS.*`, `Report` shape) and the `listing_hidden` / `report_resolved` notifications |
| 2026-12-12 | M1 | Khalti / eSewa payments for short stays (`API.PAYMENTS.*`), `totalPrice` / `paymentStatus` / `paidAt` on `Booking`, `booking_paid` / `refund_sent` notifications |
| 2026-12-12 | M1 | Saved searches (`API.SAVED_SEARCHES.*`, `SavedSearch` shape), the `saved_search_match` notification; `GET /api/listings` limits `q` to 100 characters |
| 2026-12-23 | redesign | `?minBedrooms` and `?sort` (`LISTING_SORT`) on `API.LISTINGS.LIST`, `bedrooms` and `sampleTour` on ListingSummary. No database change |
| 2026-12-23 | property facts | Seven optional facts and `sampleFacts` on `Listing` and in `API.LISTINGS.CREATE` / `UPDATE`; `?minRoadWidth`, `?waterSupply`, `?facing`, `?parking` on `API.LISTINGS.LIST` and in saved searches. Migration `013` |
| 2026-12-23 | availability and interest | New module STILL AVAILABLE, `API.ADMIN.LISTINGS`, listing statuses `unconfirmed`, `paused`, `closed`, `lastConfirmedAt` and `hidesAt` on listings, `interest` in `API.LISTINGS.ONE`. **Changed:** views count once a day instead of once an hour, without admins and bots; `daily` replaces `dailyPageViews` in `ListingStats`. Migration `014` |
| 2026-12-23 | time of day | `northOffsetDegrees` on `Listing` and in `API.LISTINGS.UPDATE` (whole number 0 to 359, or null), `tourLitUrl` on `Listing`, `API.SCANS.UPLOAD_LIT_TOUR`, `&time=` on `SHARE.LISTING`, `TOUR_TIME` in shared/constants.js |
| 2026-12-25 | first fixes | `q` on `API.LISTINGS.LIST` is read as words, best match first, with `understood` in the answer; saved searches match the same way. New `API.LISTINGS.SUGGEST` and `API.LISTINGS.SIMILAR`. New chat event `READ_CONVERSATION`; joining a conversation no longer marks it as read. No database change |
| 2026-12-25 | modern touches | `tourUrl` is now part of `ListingSummary` too (for the 360° peek on the cards) |
| 2026-12-25 | app, photos, recent | `photoUrls` on `ListingSummary`, new `API.LISTINGS.BY_IDS` |
| 2026-12-26 | overview and amenities | `landAreaSqft`, `furnishing` and `amenities` on `Listing` and in `API.LISTINGS.CREATE` / `UPDATE`, all optional. Migration `016` |
| 2026-12-25 | share link | New `API.AUTH.DEMO_LOGIN`. All `API.AUTH` calls that take a password or a code, or send one, answer `429` with `Retry-After` after too many tries (`auth.limits.js`) |
| 2026-12-31 | walk together | New Socket.IO namespace `TOGETHER_NAMESPACE` with `TOGETHER_EVENTS`: two people in one 3D tour, no login, nothing saved |
