// Values that BOTH frontend and backend (and the database) must agree on.
// The strings on the right are what gets stored in the database and sent over the API.
// Changing one here? Also update the CHECK constraint in server/db/migrations and tell the team.

export const ROLES = {
  BUYER: "buyer",
  SELLER: "seller",
  ADMIN: "admin",
};

export const LISTING_TYPE = {
  SALE: "sale",
  RENT: "rent",
  SHORT_STAY: "short_stay",
};

export const LISTING_STATUS = {
  DRAFT: "draft", // created, no 3D tour yet
  AWAITING_SCAN: "awaiting_scan",
  LIVE: "live", // visible to buyers
  UNCONFIRMED: "unconfirmed", // not in the search: the seller did not confirm it (STILL_AVAILABLE)
  PAUSED: "paused", // the seller took it off for now
  CLOSED: "closed", // the seller sold or rented it
  ARCHIVED: "archived", // hidden by an admin after a report
};

// Scanned and published. The seller moves a listing between these with one click, and only these.
export const MARKET_STATUSES = [
  LISTING_STATUS.LIVE,
  LISTING_STATUS.UNCONFIRMED,
  LISTING_STATUS.PAUSED,
  LISTING_STATUS.CLOSED,
];

// "Is this home still available?" Days since the seller last confirmed it
// (listings.last_confirmed_at). The server checks every hour. Sample listings are left out.
export const STILL_AVAILABLE = {
  FIRST_REMINDER_DAYS: 25,
  SECOND_REMINDER_DAYS: 30,
  HIDE_DAYS: 35,
  // After the server was off for a while, the steps still come at least this far apart, so that
  // no home is hidden without two reminders and time to answer
  MIN_DAYS_BETWEEN: 4,
  LINK_DAYS: 14, // how long the link in a reminder email works
  CHECK_EVERY_MINUTES: 60,
};

// What a seller can answer, and the status the listing then gets
export const AVAILABILITY_ANSWER = {
  AVAILABLE: "available",
  CLOSED: "closed", // sold or rented
  PAUSED: "paused",
};

// What "closed" is called: it depends on what the home was offered for
export const CLOSED_LABEL = {
  [LISTING_TYPE.SALE]: "Sold",
  [LISTING_TYPE.RENT]: "Rented",
  [LISTING_TYPE.SHORT_STAY]: "No longer offered",
};

// The tabs of "Listings" in the admin dashboard (GET /api/admin/listings ?filter=)
export const ADMIN_LISTING_FILTER = {
  UNCONFIRMED: "unconfirmed", // asked and not answered yet, or hidden because of it
  OFF_MARKET: "off_market", // paused, sold or rented
  ALL: "all",
};

// The time of day a 3D tour is shown at (?time=evening in the tour's address). DAY is the default.
export const TOUR_TIME = {
  MORNING: "morning",
  DAY: "day",
  EVENING: "evening",
  NIGHT: "night",
};

export const SCAN_STATUS = {
  PENDING: "pending", // seller asked
  SCHEDULED: "scheduled", // admin picked a date
  SCANNED: "scanned", // captured on site, processing
  PUBLISHED: "published", // 3D tour uploaded and attached to the listing
  CANCELLED: "cancelled",
};

export const BOOKING_KIND = {
  VIEWING: "viewing",
  STAY: "stay",
};

// The part of the day that suits a visitor (bookings.viewing_time; CHECK in 017_viewing_time.sql).
// hours: from, to. Stays have none.
export const VIEWING_TIME = {
  MORNING: "morning",
  MIDDAY: "midday",
  AFTERNOON: "afternoon",
};
export const VIEWING_HOURS = {
  [VIEWING_TIME.MORNING]: [8, 11],
  [VIEWING_TIME.MIDDAY]: [11, 14],
  [VIEWING_TIME.AFTERNOON]: [14, 17],
};

export const BOOKING_STATUS = {
  REQUESTED: "requested",
  CONFIRMED: "confirmed",
  DECLINED: "declined",
  CANCELLED: "cancelled",
};

// Paying for a short stay (bookings.payment_status; viewings are free and have none).
// unpaid -> paid after Khalti/eSewa; a paid stay that is cancelled -> refund_due -> refunded.
export const PAYMENT_STATUS = {
  UNPAID: "unpaid",
  PAID: "paid",
  REFUND_DUE: "refund_due",
  REFUNDED: "refunded",
};

export const PAYMENT_PROVIDER = {
  KHALTI: "khalti",
  ESEWA: "esewa",
};

// What a notification is about (notifications.kind). The text is made by the server.
export const NOTIFICATION_KIND = {
  BOOKING_REQUESTED: "booking_requested", // to the seller
  BOOKING_CONFIRMED: "booking_confirmed", // to the person who booked
  BOOKING_DECLINED: "booking_declined", // to the person who booked
  BOOKING_CANCELLED: "booking_cancelled", // to the seller
  SCAN_SCHEDULED: "scan_scheduled", // to the seller
  SCAN_SCANNED: "scan_scanned",
  SCAN_CANCELLED: "scan_cancelled",
  TOUR_PUBLISHED: "tour_published",
  SELLER_VERIFIED: "seller_verified",
  LISTING_HIDDEN: "listing_hidden", // to the seller, after reports
  REPORT_RESOLVED: "report_resolved", // to the person who reported
  BOOKING_PAID: "booking_paid", // to the host
  REFUND_SENT: "refund_sent", // to the guest
  SAVED_SEARCH_MATCH: "saved_search_match", // a new home matches a saved search
  AVAILABILITY_REMINDER: "availability_reminder", // to the seller: is it still available?
  LISTING_UNCONFIRMED: "listing_unconfirmed", // to the seller: hidden, nobody confirmed it
};

export const NOTIFICATIONS = {
  LIST_SIZE: 30, // newest first in the bell
  POLL_SECONDS: 30, // the bell asks for new ones this often (and on focus / page change)
  // A new chat message is emailed only if the person hasn't been in that chat for this long
  MESSAGE_EMAIL_IDLE_MINUTES: 15,
};

// "Report this listing" (listing_reports.reason; CHECK constraint in 010_listing_reports.sql)
export const REPORT_REASON = {
  WRONG_INFO: "wrong_info",
  NOT_AVAILABLE: "not_available",
  FAKE: "fake",
  PHOTOS_MISMATCH: "photos_mismatch",
  OFFENSIVE: "offensive",
  OTHER: "other", // details required
};

export const REPORT_REASON_LABEL = {
  wrong_info: "Wrong price or details",
  not_available: "No longer available",
  fake: "Fake listing or scam",
  photos_mismatch: "Photos or 3D tour don't match the home",
  offensive: "Offensive or inappropriate",
  other: "Something else",
};

export const REPORT_STATUS = {
  OPEN: "open", // waiting for an admin
  DISMISSED: "dismissed", // checked, nothing wrong
  ACTIONED: "actioned", // the listing was hidden
};

export const REPORTS = {
  DETAILS_MAX_LENGTH: 1000,
  PER_DAY: 10, // reports one person can send in 24 hours
};

// The Contact page (contact_messages.topic; CHECK constraint in 018_contact_messages.sql)
export const CONTACT_TOPIC = {
  HOME: "home",
  OWNER: "owner",
  TOUR: "tour",
  ACCOUNT: "account",
  PRIVACY: "privacy",
  OTHER: "other",
};
export const CONTACT_TOPIC_LABEL = {
  [CONTACT_TOPIC.HOME]: "Finding or booking a home",
  [CONTACT_TOPIC.OWNER]: "Listing my property",
  [CONTACT_TOPIC.TOUR]: "A 3D tour",
  [CONTACT_TOPIC.ACCOUNT]: "My account",
  [CONTACT_TOPIC.PRIVACY]: "My data",
  [CONTACT_TOPIC.OTHER]: "Something else",
};
export const CONTACT = {
  NAME_MAX_LENGTH: 100,
  EMAIL_MAX_LENGTH: 200,
  MESSAGE_MAX_LENGTH: 2000,
  PER_HOUR: 10, // tries from one visitor
};

// "Save this search" on the Search page, with an alert when a new home matches
export const SAVED_SEARCHES = {
  MAX_PER_USER: 20,
  NAME_MAX_LENGTH: 60,
  QUERY_MAX_LENGTH: 100, // the keywords box (also for normal searches)
};

// Home loan calculator on for-sale listings and its own page. The defaults are only a
// starting point that the buyer changes: every bank sets its own rate and limits.
export const MORTGAGE = {
  DEFAULT_RATE: 9, // % a year
  DEFAULT_YEARS: 20,
  DEFAULT_DOWN_PAYMENT_PCT: 30, // banks lend only part of the price
  MAX_RATE: 20,
  MAX_YEARS: 30,
};

// The order of search results (GET /api/listings ?sort=)
export const LISTING_SORT = {
  NEWEST: "newest", // when sort is left out
  PRICE_LOW: "price_low", // lowest price first
  PRICE_HIGH: "price_high",
  AREA_LARGE: "area_large", // largest first, homes without an area last
};

export const DISTRICTS = ["Kathmandu", "Lalitpur", "Bhaktapur", "Kaski", "Chitwan"];

// How land is measured, by district (shared/area.js does the maths).
//   ropani: hill system, ropani-aana-paisa-daam (Kathmandu valley, Pokhara)
//   bigha:  Terai system, bigha-kattha-dhur (the plains, e.g. Chitwan)
export const AREA_SYSTEM = {
  ROPANI: "ropani",
  BIGHA: "bigha",
};

// Every district in DISTRICTS must be here. New district? Add it to both.
export const DISTRICT_AREA_SYSTEM = {
  Kathmandu: AREA_SYSTEM.ROPANI,
  Lalitpur: AREA_SYSTEM.ROPANI,
  Bhaktapur: AREA_SYSTEM.ROPANI,
  Kaski: AREA_SYSTEM.ROPANI,
  Chitwan: AREA_SYSTEM.BIGHA,
};

// Number of floors a listing can have (listings.floors, CHECK in 007_listing_floors.sql)
export const FLOORS = { MIN: 1, MAX: 10 };

// Property facts (shared/property-facts.js checks them; CHECKs in 013_property_facts.sql).
// All optional: NULL in the database = the seller has not said.
export const ROAD_TYPE = {
  BLACKTOPPED: "blacktopped",
  GRAVEL: "gravel",
  EARTHEN: "earthen",
};

export const ROAD_TYPE_LABEL = {
  blacktopped: "Blacktopped",
  gravel: "Gravel",
  earthen: "Earthen",
};

// A home can have several
export const WATER_SUPPLY = {
  MUNICIPAL: "municipal", // the public pipe; Melamchi in the Kathmandu valley
  WELL: "well",
  BORING: "boring",
  TANKER: "tanker",
};

export const WATER_SUPPLY_LABEL = {
  municipal: "Municipal or Melamchi",
  well: "Well",
  boring: "Borehole",
  tanker: "Tanker",
};

// The side of the front of the house
export const FACING = {
  NORTH: "north",
  NORTH_EAST: "north_east",
  EAST: "east",
  SOUTH_EAST: "south_east",
  SOUTH: "south",
  SOUTH_WEST: "south_west",
  WEST: "west",
  NORTH_WEST: "north_west",
};

export const FACING_LABEL = {
  north: "North",
  north_east: "North-east",
  east: "East",
  south_east: "South-east",
  south: "South",
  south_west: "South-west",
  west: "West",
  north_west: "North-west",
};

export const FURNISHING = {
  UNFURNISHED: "unfurnished",
  SEMI_FURNISHED: "semi_furnished",
  FURNISHED: "furnished",
};

export const FURNISHING_LABEL = {
  unfurnished: "Unfurnished",
  semi_furnished: "Semi-furnished",
  furnished: "Furnished",
};

// What a home has, in the order in which it is shown. Bedrooms, bathrooms, parking and water are
// facts of their own and are not repeated here. New ones also go into a migration (016_home_details.sql)
// and get an icon in client/src/utils/amenities.js.
export const AMENITY_LABEL = {
  living_room: "Living room",
  kitchen: "Kitchen",
  dining_room: "Dining room",
  puja_room: "Puja room",
  study: "Study",
  laundry: "Laundry",
  store_room: "Store room",
  balcony: "Balcony",
  terrace: "Terrace",
  garden: "Garden",
  garage: "Garage",
  swimming_pool: "Swimming pool",
  lift: "Lift",
  air_conditioning: "Air conditioning",
  hot_water: "Hot water",
  water_tank: "Water tank",
  internet: "Internet",
  security_camera: "Security camera",
  power_backup: "Power backup",
  solar_power: "Solar power",
  rainwater: "Rainwater tank",
  ev_charger: "EV charger",
  earthquake_resistant: "Earthquake resistant",
};

export const AMENITIES = Object.keys(AMENITY_LABEL);

export const PROPERTY_FACTS = {
  LAND_AREA_MIN_SQFT: 50,
  LAND_AREA_MAX_SQFT: 10000000,
  ROAD_WIDTH_MIN_FT: 1,
  ROAD_WIDTH_MAX_FT: 200,
  YEAR_BUILT_MIN_BS: 1700, // the latest is this year
  PARKING_MAX: 50, // cars, and bikes
};

// The "Parking" search filter: at least one space for a car, for a bike, or for each
export const PARKING_FILTER = {
  CAR: "car",
  BIKE: "bike",
  BOTH: "both",
};

export const LIMITS = {
  SIMILAR: 4, // homes under a listing
  CLOSEST: 3, // homes shown when a search finds nothing
  CARD_PHOTOS: 5, // to swipe through on a listing card
  RECENT_HOMES: 8, // "Recently viewed" on the home page
  OTP_LENGTH: 6,
  OTP_EXPIRY_MINUTES: 10,
  OTP_RESEND_SECONDS: 60,
  PASSWORD_MIN_LENGTH: 8,
  MAX_COMPARE: 3,
  PAGE_SIZE: 20,
};

// "What's nearby" on the Listing page (GET /api/listings/:id/nearby, data from OpenStreetMap).
// The server maps OSM tags to these categories (server/src/modules/nearby/nearby.service.js).
export const NEARBY_CATEGORY = {
  SCHOOL: "school",
  HEALTH: "health", // hospitals and clinics
  PHARMACY: "pharmacy",
  BUS_STOP: "bus_stop",
  WORSHIP: "worship", // temples, stupas, churches, mosques
  MARKET: "market", // markets and supermarkets
  BANK: "bank", // banks and ATMs
};

export const NEARBY = {
  RADIUS_METERS: 1000,
  MAX_PER_CATEGORY: 10,
  CACHE_HOURS: 24 * 14, // schools and temples rarely move; an old answer is shown while a new one comes
  WARM_PAUSE_MS: 6000, // between two homes when the server prepares them in advance
  WARM_TIMEOUT_MS: 45000, // for each server then: nobody is waiting for the answer
  WARM_FAILURES: 3, // in a row, then it leaves Overpass in peace until the next round
  WARM_EVERY_MINUTES: 30, // then it looks for homes that are new
  FAILED_CACHE_MINUTES: 10, // after Overpass fails, wait this long before asking again
  TIMEOUT_MS: 20000, // how long a visitor waits, for all servers together ...
  SERVER_TIMEOUT_MS: 12000, // ... and for one of them, so that a slow first one leaves time for the next
  WALK_METERS_PER_MINUTE: 80,
};

// Short-stay availability calendar (GET /api/listings/:id/availability).
// Stays with these statuses block their nights on the calendar.
export const AVAILABILITY = {
  BLOCKING_STATUSES: [BOOKING_STATUS.REQUESTED, BOOKING_STATUS.CONFIRMED],
  DEFAULT_MONTHS: 6, // from today, when ?from / ?to are left out
  MAX_MONTHS: 12, // longest range one request may ask for
};

// What was opened, for seller stats (listing_views.kind; CHECK constraint in 005_listing_views.sql)
export const VIEW_KIND = {
  PAGE: "page", // the listing page
  TOUR: "tour", // the 3D tour
};

// Everyone counts once a day for each listing and kind. The owner, admins and known bots never do.
export const STATS = {
  WINDOW_DAYS: 30, // "last 30 days" numbers and the daily charts
  TIME_ZONE: "Asia/Kathmandu", // where a "day" starts
  SESSION_KEY_MAX_LENGTH: 64,
};

// The numbers everyone sees on a listing page. Totals only, and only real ones.
export const INTEREST = {
  VIEW_DAYS: 7, // people who opened the page or the tour
  VISIT_DAYS: 30, // visits people asked for
  MIN_SHOWN: 3, // a smaller number is not shown, and not sent to the browser either
};

// Walking route from a listing to a place (GET /api/listings/:id/route, OSRM foot routing)
export const WALKING_ROUTE = {
  CACHE_HOURS: 24,
  FAILED_CACHE_MINUTES: 10,
  TIMEOUT_MS: 8000,
  RATE_LIMIT_PER_MINUTE: 30, // per IP: protects the free routing server
  MAX_DISTANCE_METERS: 20000, // further than this isn't a walk; refused before asking the router
  // Destinations must be in Nepal (roughly)
  BOUNDS: { MIN_LAT: 26.3, MAX_LAT: 30.5, MIN_LNG: 80, MAX_LNG: 88.3 },
};
