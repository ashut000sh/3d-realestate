# Database

PostgreSQL 16. Tables are created by the SQL files in `server/db/migrations/`, run in name order
by `npm run db:migrate -w server`. Sample data: `npm run db:seed` (empties every table first).

**Rules**

- Never edit a migration that has been merged. Add a new numbered file (`004_...sql`).
- Column names are `snake_case`. The API sends them as `camelCase` (`full_name` → `fullName`).
- Every status and type value must match `shared/constants.js`.
- Only `*.service.js` files run SQL, and always with `$1, $2` parameters, never by joining strings.

## Migrations

| File | What it does |
|---|---|
| `001_init.sql` | All 8 tables and their indexes |
| `002_message_read_at.sql` | `messages.read_at` (for unread counts) and indexes on `conversations.buyer_id` / `seller_id` |
| `003_otp_attempts.sql` | `otp_codes.attempts` (wrong OTP guesses; the code is used up after 5) |
| `004_saved_listings.sql` | `saved_listings`: each user's saved homes (the heart button) |
| `005_listing_views.sql` | `listing_views`: listing page views and 3D tour opens (seller stats) |
| `006_seller_verification.sql` | `users.seller_verified_at` and `seller_verified_by` ("Verified seller" badge) |
| `007_listing_floors.sql` | `listings.floors` (1 to 10, default 1) for the area card |
| `008_password_reset.sql` | `otp_codes.purpose` (`verify` or `reset`) and `users.password_changed_at` (logs out other devices) |
| `009_notifications.sql` | `notifications` (the bell) and `users.email_notifications` (email switch) |
| `010_listing_reports.sql` | `listing_reports`: "Report this listing" and the admin's decision |
| `011_payments.sql` | `bookings.total_price`, `payment_status`, `paid_at` and the `payments` table (Khalti / eSewa for stays) |
| `012_saved_searches.sql` | `saved_searches` and `saved_search_alerts` (new-home alerts for saved searches) |
| `013_property_facts.sql` | Optional property facts on `listings`: road, water, facing, year built, parking |
| `014_still_available.sql` | `listings.last_confirmed_at`, `is_sample`, three new listing statuses and `availability_reminders` |
| `015_time_of_day.sql` | `listings.north_offset_degrees` and `tour_lit_url` for the time of day in the 3D tour |
| `016_home_details.sql` | Optional land area, furnishing and amenities on `listings` |
| `017_viewing_time.sql` | `bookings.viewing_time`: morning, midday or afternoon, the time of day that suits a visitor for a viewing |
| `018_contact_messages.sql` | `contact_messages`: what people write to the team on the Contact page, and when it was answered |

`schema_migrations` (made by the migration runner) remembers which files already ran.

Not in the database: **nearby places** (`GET /api/listings/:id/nearby`) come from OpenStreetMap and
are cached in server memory for 24 hours, keyed by listing id and location. No table, no migration.

## How the tables connect

```mermaid
erDiagram
    users ||--o{ otp_codes : "gets"
    users ||--o{ listings : "sells"
    listings ||--o{ listing_images : "has photos"
    listings ||--o{ scan_requests : "asks for a scan"
    users ||--o{ scan_requests : "seller"
    listings ||--o{ bookings : "is booked"
    users ||--o{ bookings : "books"
    listings ||--o{ conversations : "is about"
    users ||--o{ conversations : "buyer / seller"
    conversations ||--o{ messages : "contains"
    users ||--o{ messages : "sends"
    users ||--o{ saved_listings : "saves"
    listings ||--o{ saved_listings : "is saved"
    listings ||--o{ listing_views : "is viewed"
    users |o--o{ listing_views : "views"
    users ||--o{ notifications : "gets"
    listings ||--o{ listing_reports : "is reported"
    users ||--o{ listing_reports : "reports"
    bookings ||--o{ payments : "is paid by"
    users ||--o{ saved_searches : "saves"
    users ||--o{ saved_search_alerts : "was told about"
    listings ||--o{ saved_search_alerts : "was announced"
    listings ||--o{ availability_reminders : "is asked about"
```

Deleting a listing also deletes its photos, scan requests, bookings and conversations
(`ON DELETE CASCADE`) and its views. Deleting a user deletes their OTP codes, saved homes, saved searches, notifications and the reports they sent.
Deleting a listing also deletes its reports and availability reminders.

## Tables

### users

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| full_name | TEXT | required |
| email | TEXT | required, unique, saved in lower case |
| phone | TEXT | optional |
| password_hash | TEXT | bcrypt hash; never sent by the API |
| role | TEXT | `buyer`, `seller` or `admin` (`ROLES`). Admins can't sign up; they are added by hand or by the seed |
| is_verified | BOOLEAN | `true` after the email OTP is entered ("Email verified" badge) |
| created_at | TIMESTAMPTZ | |
| seller_verified_at | TIMESTAMPTZ | sellers only: when an admin checked their documents in person ("Verified seller" badge). `NULL` = not verified |
| seller_verified_by | INT → users | the admin who verified them; `NULL` if not verified (or that admin was deleted) |
| password_changed_at | TIMESTAMPTZ | last password change or reset (migration 008). Login tokens made before it are refused. `NULL` = never changed |
| email_notifications | BOOLEAN | `true` (default) = also email notifications and chat messages while away (migration 009) |

"Verified tour" has no column: a listing has it when one of its `scan_requests` is `published`.

### otp_codes

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| user_id | INT → users | |
| code_hash | TEXT | bcrypt hash of the 6-digit code; the code itself is never stored |
| expires_at | TIMESTAMPTZ | 10 minutes after it is made (`LIMITS.OTP_EXPIRY_MINUTES`) |
| used_at | TIMESTAMPTZ | set when the code is accepted, or after 5 wrong tries |
| attempts | INT | wrong guesses so far (migration 003) |
| purpose | TEXT | `verify` (signup email) or `reset` (forgot password), migration 008. A code only works for its own purpose |

Only the newest unused, unexpired code counts, so "Resend" makes older codes useless.

### listings

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| seller_id | INT → users | always taken from the login token, never from the request |
| title, description | TEXT | |
| type | TEXT | `sale`, `rent`, `short_stay` (`LISTING_TYPE`) |
| status | TEXT | `draft`, `awaiting_scan`, `live`, `unconfirmed`, `paused`, `closed`, `archived` (`LISTING_STATUS`); see below |
| price | NUMERIC(14,2) | rupees; per month for rent, per night for short stays |
| district | TEXT | one of `DISTRICTS` |
| address | TEXT | |
| lat, lng | DOUBLE PRECISION | for the maps; optional |
| bedrooms, bathrooms, area_sqft | INT | optional. Area is stored in **sq ft only**; ropani-aana and bigha-kattha-dhur are worked out on the fly (`shared/area.js`) |
| floors | INT | 1 to 10, default 1 (`FLOORS` in shared/constants.js). Added in `007_listing_floors.sql` |
| road_width_ft | NUMERIC(4,1) | feet, 1 to 200. This and the facts below are optional: `NULL` = the seller has not said. Added in `013_property_facts.sql`, checked by `shared/property-facts.js` |
| road_type | TEXT | `blacktopped`, `gravel`, `earthen` (`ROAD_TYPE`) |
| water_supply | TEXT[] | one or more of `municipal`, `well`, `boring`, `tanker` (`WATER_SUPPLY`); never an empty list |
| facing | TEXT | one of 8 directions (`FACING`) |
| year_built_bs | INT | Bikram Sambat. The AD years are worked out on the fly |
| car_parking, bike_parking | INT | spaces, 0 to 50. 0 = none |
| land_area_sqft | INT | the whole plot in sq ft, from 50; `area_sqft` is the built-up area. Added with the next two in `016_home_details.sql`, `NULL` = not said |
| furnishing | TEXT | `unfurnished`, `semi_furnished`, `furnished` (`FURNISHING`) |
| amenities | TEXT[] | one or more of `AMENITIES` (kitchen, garden, lift, ...); never an empty list |
| sample_facts | BOOLEAN | the facts are invented for a sample listing (`db/sample-facts.js`) and shown as "Sample facts"; `false` as soon as the seller changes one |
| tour_url | TEXT | `/uploads/tours/<id>.glb`, set when the 3D tour is published |
| north_offset_degrees | SMALLINT | which way the house stands, 0 to 359: degrees clockwise, seen from above, from the 3D model's −Z axis to true north. `NULL` = the seller has not set it. Added in `015_time_of_day.sql` |
| tour_lit_url | TEXT | `/uploads/tours/<id>-lit.glb`, an optional second file of a scan whose light is painted in. Both are cleared when a new tour is published |
| last_confirmed_at | TIMESTAMPTZ | when the seller last said it is available, or our team published its tour. Added in `014_still_available.sql`; listings from before count as confirmed on that day |
| is_sample | BOOLEAN | a sample listing that comes with the website: its seller is never asked, and it never leaves the search by itself |
| created_at | TIMESTAMPTZ | |

Index `idx_listings_search (status, type, district, price)` serves the search page.
Only `live` listings appear in search and compare. `unconfirmed`, `paused` and `closed` ones can still be
opened by their link; only their seller and admins can open the others.

### listing_images

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| listing_id | INT → listings | |
| url | TEXT | `/uploads/listings/<listingId>/<file>` (or a full URL in seed data) |
| position | INT | order of the photos; the lowest (0) is the cover |

### scan_requests

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| listing_id | INT → listings | at most one open request (pending, scheduled, scanned) per listing |
| seller_id | INT → users | |
| preferred_date | DATE | the seller's wish |
| scheduled_for | TIMESTAMPTZ | the visit the admin booked |
| notes | TEXT | gate code, who opens the door... |
| status | TEXT | `SCAN_STATUS`; see below |
| created_at | TIMESTAMPTZ | |

### bookings

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| listing_id | INT → listings | live listings only, not your own |
| user_id | INT → users | who booked |
| kind | TEXT | `viewing` or `stay` (`BOOKING_KIND`); stays only on `short_stay` listings |
| date | DATE | viewing date, or check-in for a stay |
| check_out | DATE | stays only, after `date` |
| message | TEXT | optional, up to 1000 characters |
| status | TEXT | `requested`, `confirmed`, `declined`, `cancelled` (`BOOKING_STATUS`) |
| created_at | TIMESTAMPTZ | |
| total_price | NUMERIC(14,2) | stays only: nights × nightly price, fixed when booked (migration 011). `NULL` for viewings |
| payment_status | TEXT | stays only: `unpaid` → `paid`; a paid stay that is cancelled → `refund_due` → `refunded` (`PAYMENT_STATUS`). `NULL` for viewings |
| paid_at | TIMESTAMPTZ | when the payment was confirmed by the gateway |

Two confirmed stays on the same listing can't overlap (checked when booking and when confirming).

The short-stay calendar (`GET /api/listings/:id/availability`) reads this table: stays that are
`requested` or `confirmed` block their nights `date` … `check_out - 1`. Only the dates leave the
server. No new columns or migration.

### listing_views

| Column | Type | Notes |
|---|---|---|
| id | BIGSERIAL | primary key |
| listing_id | INT → listings | `ON DELETE CASCADE` |
| viewer_id | INT → users | logged-in viewer; `NULL` for anonymous visitors. Set to `NULL` if the user is deleted, so the view still counts |
| kind | TEXT | `page` or `tour` (`VIEW_KIND`) |
| session_key | TEXT | random id of the visitor's browser. Kept for logged-in viewers too, so that someone who logs in later is not counted as a second person |
| created_at | TIMESTAMPTZ | |

Index `(listing_id, kind, created_at)`: used both for the "already counted today?" check and
for the stats. The API writes at most one row per person per listing per kind per day (Nepal time),
and never for the listing's owner, admins or known bots. Only `server/src/modules/stats/` writes this table.

### saved_listings

| Column | Type | Notes |
|---|---|---|
| user_id | INT → users | part of the primary key |
| listing_id | INT → listings | part of the primary key, so a home is saved once per user |
| created_at | TIMESTAMPTZ | "newest saved first" on the Saved page |

### conversations

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| listing_id | INT → listings | |
| buyer_id, seller_id | INT → users | |
| created_at | TIMESTAMPTZ | |

`UNIQUE (listing_id, buyer_id)`: one conversation per listing per buyer.

### messages

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| conversation_id | INT → conversations | |
| sender_id | INT → users | must be the buyer or seller of the conversation |
| body | TEXT | up to 2000 characters |
| created_at | TIMESTAMPTZ | |
| read_at | TIMESTAMPTZ | when the other person read it; `NULL` = unread (migration 002) |

### notifications

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| user_id | INT → users | who it is for; deleted with the user |
| kind | TEXT | `NOTIFICATION_KIND` in `shared/constants.js` |
| title, body | TEXT | ready-made text, written by the server |
| link | TEXT | website path to open, e.g. `/bookings`; may be `NULL` |
| read_at | TIMESTAMPTZ | `NULL` = unread |
| created_at | TIMESTAMPTZ | |

Index `(user_id, created_at DESC)` for the bell. Written only by `server/src/modules/notifications/`.

### listing_reports

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| listing_id | INT → listings | deleted with the listing |
| reporter_id | INT → users | who reported; deleted with the user |
| reason | TEXT | `REPORT_REASON`: `wrong_info`, `not_available`, `fake`, `photos_mismatch`, `offensive`, `other` |
| details | TEXT | optional (required for `other` by the API), up to 1000 characters |
| status | TEXT | `open`, `dismissed` (nothing wrong) or `actioned` (listing hidden) |
| resolved_at | TIMESTAMPTZ | when an admin handled it |
| resolved_by | INT → users | that admin; `NULL` if open (or the admin was deleted) |
| created_at | TIMESTAMPTZ | |

Partial unique index `(listing_id, reporter_id) WHERE status = 'open'`: one open report per
person per listing (they can report again after it's handled). Index `(status, created_at)` for
the admin list. Written only by `server/src/modules/reports/`.

### payments

Every attempt to pay for a stay (a closed tab or a failed card leaves an attempt behind).

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| booking_id | INT → bookings | deleted with the booking |
| user_id | INT → users | the guest who paid |
| provider | TEXT | `khalti` or `esewa` (`PAYMENT_PROVIDER`) |
| amount | NUMERIC(14,2) | rupees (Khalti gets it ×100 in paisa) |
| status | TEXT | `initiated`, `completed` or `failed` |
| reference | TEXT | unique: Khalti `pidx` / our eSewa `transaction_uuid` |
| provider_transaction_id | TEXT | Khalti `transaction_id` / eSewa `ref_id`, once completed |
| created_at, completed_at | TIMESTAMPTZ | |

Partial unique index `(booking_id) WHERE status = 'completed'`: a booking can be paid only once.
Written only by `server/src/modules/payments/`.

### saved_searches

"Save search" on the Search page.

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key |
| user_id | INT → users | deleted with the user |
| name | TEXT | the user's name for it (at most 60 characters) |
| filters | JSONB | only the filters that are set: `q, type, district, minPrice, maxPrice, minBedrooms, minArea, minRoadWidth, waterSupply, facing, parking, verifiedSeller` (as `shared/search-filters.js` reads them) |
| alerts | BOOLEAN | notify about new matching homes (default `true`) |
| created_at | TIMESTAMPTZ | newest first on the Saved page |

Unique index `(user_id, filters)`: the same search can't be saved twice (JSONB ignores key order).

### saved_search_alerts

Which new homes each person was already told about, so a listing that goes live again doesn't alert twice.

| Column | Type | Notes |
|---|---|---|
| user_id | INT → users | part of the primary key |
| listing_id | INT → listings | part of the primary key |
| created_at | TIMESTAMPTZ | when the alert was sent |

Both tables are written only by `server/src/modules/saved-searches/`.

### availability_reminders

One row for every "Is this home still available?" that was sent. The row is also the one-time link
in that email. Only `server/src/modules/still-available/` writes this table.

| Column | Type | Notes |
|---|---|---|
| id | SERIAL | primary key; the signed token in the link holds it |
| listing_id | INT → listings | `ON DELETE CASCADE` |
| confirmed_at | TIMESTAMPTZ | the `last_confirmed_at` it asks about |
| stage | TEXT | `first` (day 25), `second` (day 30), `hidden` (day 35) |
| created_at | TIMESTAMPTZ | when it was sent |
| expires_at | TIMESTAMPTZ | the link works until then (14 days) |
| used_at | TIMESTAMPTZ | set when the question was answered in any way; the link is then closed |

`UNIQUE (listing_id, confirmed_at, stage)`: this is what makes the check safe to run twice.

## Status flows

**Listing and scan request** (the main flow of the app):

```
Seller adds a property        listing: draft
Seller requests a scan        listing: awaiting_scan   request: pending
Admin books the visit                                  request: scheduled (scheduled_for set)
Team scans with the iPhone                             request: scanned
Admin uploads the .glb        listing: live + tour_url request: published
Cancelled at any open step    listing back to draft    request: cancelled
```

A request becomes `published` only by uploading its tour, so no listing goes live without a 3D file.

**Still available?** (published homes only; samples are left out)

```
Nobody confirms it for 35 days    live -> unconfirmed   (reminders on day 25 and 30)
Seller: "Pause"                   -> paused
Seller: "Sold" / "Rented"         -> closed
Seller: "Still available"         any of these three -> live, last_confirmed_at = now
Admin hides it after a report     -> archived           (the seller can't bring it back)
```

**Booking:** `requested` → the listing's seller sets `confirmed` or `declined`;
the person who booked can set `cancelled` while it is `requested` or `confirmed`.
