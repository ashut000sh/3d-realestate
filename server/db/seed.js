// Fills the database with sample data for testing. Usage: npm run db:seed -w server
// WARNING: it first EMPTIES every table, so never run it against real data.
// Run the migrations first: npm run db:migrate -w server
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import pg from "pg";
import {
  BOOKING_KIND,
  BOOKING_STATUS,
  DISTRICTS,
  LISTING_STATUS,
  LISTING_TYPE,
  ROLES,
  SCAN_STATUS,
  VIEWING_TIME,
} from "@realestate/shared";
import { addSampleFacts } from "./sample-facts.js";

const PASSWORD = "Password123!";

// ---------- the sample data ----------

const USERS = [
  { key: "admin", fullName: "Admin Team", email: "admin@test.com", role: ROLES.ADMIN },
  { key: "ram", fullName: "Ram Thapa", email: "ram.seller@test.com", role: ROLES.SELLER },
  { key: "sita", fullName: "Sita Shrestha", email: "sita.seller@test.com", role: ROLES.SELLER },
  { key: "hari", fullName: "Hari Gurung", email: "hari.seller@test.com", role: ROLES.SELLER },
  { key: "gita", fullName: "Gita Rai", email: "gita.buyer@test.com", role: ROLES.BUYER },
  { key: "bikash", fullName: "Bikash Tamang", email: "bikash.buyer@test.com", role: ROLES.BUYER },
  { key: "anita", fullName: "Anita Magar", email: "anita.buyer@test.com", role: ROLES.BUYER },
];

// Rough centre of each district, so map markers land in the right place
const DISTRICT_CENTRE = {
  Kathmandu: [27.7172, 85.324],
  Lalitpur: [27.6644, 85.3188],
  Bhaktapur: [27.671, 85.4298],
  Kaski: [28.2096, 83.9856],
  Chitwan: [27.5291, 84.3542],
};

// Sample 3D tours. Every live listing gets one, matched to its kind of property.
// The .glb files are made by `npm run tours` into client/public/tours/ (git-ignored), except the
// samples below that are committed.
const TOUR_BY_KIND = {
  house: "/tours/house.glb",
  apartment: "/tours/apartment.glb",
  room: "/tours/room.glb",
  office: "/tours/office.glb",
  // Multi-storey, for the tour's "Floors" view (npm run tours makes them):
  twoStorey: "/tours/house-two-storey.glb", // levels named Level_1 / Level_2
  townhouse: "/tours/townhouse.glb", // 3 storeys, unnamed: levels are auto-detected
  // Scan-style sample, made in Blender, not a real scan or a real property: a modern eco house
  // (nodes Site, Level_1, Level_2, Level_3 = roof). Not in git: npm run tours:get (docs/3D-PIPELINE.md).
  scanStyle: "/tours/aawas-eco-house.glb",
  // A photo walkthrough (not a 3D model): photos with depth maps and the links between them,
  // opened by the Tour screen's photo viewer. Committed (docs/3D-PIPELINE.md, "Photo walkthrough").
  // No listing uses the two at the moment.
  photoWalkthrough: "/tours/newari-brick-house/tour.json",
  // A larger photo walkthrough with a floor plan of where each photo was taken
  photoWalkthroughPlan: "/tours/modern-nepali-house/tour.json",
  // Scan-style sample, made in Blender, not a real scan or a real property: a carved brick house
  // (nodes Site, Level_1 to Level_4, Level_4 = roofs). Too big for git (docs/3D-PIPELINE.md).
  carvedBrick: "/tours/aawas-nepali-house.glb",
  // Scan-style sample, made in Blender, not a real scan or a real property: a clay and timber farm
  // house round a courtyard (nodes Site, Level_1 to Level_3, Level_3 = roofs). Too big for git.
  courtyardFarm: "/tours/aawas-farm-house.glb",
  // Scan-style sample, made in Blender, not a real scan or a real property: a five-storey office
  // building of which only level 3 is for rent and has rooms (nodes Site, Level_1 to Level_6,
  // Level_6 = roof, Level_3 marked as "listed"). Too big for git.
  officeBuilding: "/tours/aawas-office-building.glb",
  // Scan-style sample, made in Blender, not a real scan or a real property: a small round cottage of
  // stone with a slate roof (nodes Site, Level_1, Level_2, Level_3 = roof). Too big for git.
  roundCottage: "/tours/aawas-sarangkot-cottage.glb",
};
// Listing title -> kind of tour
const TOUR_KIND = {
  "Thamel studio for travellers": "room",
  "Bungalow in Bhaisepati": "house",
  "Office floor in Pulchowk": "officeBuilding",
  "Family flat in Suryabinayak": "apartment",
  "Apartment in Sanepa Heights": "apartment",
  "Hotel building in Pokhara": "room",
  "Cottage near Sarangkot": "roundCottage",
  "Jungle lodge in Sauraha": "room",
  "Farm house in Bharatpur": "courtyardFarm",
  "Modern eco house in Jhamsikhel": "scanStyle",
  "Carved brick Nepali house in Bungamati": "carvedBrick",
};

// scan: the status of this listing's scan request (null = no request yet).
// The listing's own status follows from it (see listingStatusFor below).
const { SALE, RENT, SHORT_STAY } = LISTING_TYPE;
const { PENDING, SCHEDULED, SCANNED, PUBLISHED, CANCELLED } = SCAN_STATUS;
const LISTINGS = [
  {
    seller: "ram",
    type: SHORT_STAY,
    district: "Kathmandu",
    title: "Thamel studio for travellers",
    address: "Thamel Marg",
    price: 3500,
    bedrooms: 1,
    bathrooms: 1,
    areaSqft: 400,
    floors: 1,
    scan: null,
  },
  {
    seller: "ram",
    type: SALE,
    district: "Lalitpur",
    title: "Bungalow in Bhaisepati",
    address: "Bhaisepati Awas",
    price: 58000000,
    bedrooms: 5,
    bathrooms: 4,
    areaSqft: 3800,
    floors: 2,
    scan: PENDING,
  },
  {
    seller: "ram",
    type: RENT,
    district: "Lalitpur",
    title: "Office floor in Pulchowk",
    address: "Pulchowk, opposite Labim Mall",
    // A map point next to Labim Mall (an area, not a building)
    lat: 27.6771,
    lng: 85.3171,
    // The street front of the model faces west
    northOffsetDegrees: 270,
    price: 120000,
    bedrooms: 0,
    bathrooms: 2,
    areaSqft: 2500,
    floors: 1,
    // A demo office made in Blender (see TOUR_BY_KIND), not scanned by our team: no scan request,
    // so it never gets the "verified tour" badge. Its photos are renders of the same model.
    scan: null,
    description:
      "Furnished office floor of about 232 m² (2,500 sq ft) on level 3 of a five-storey building " +
      "with a lift. Reception: a desk, a sofa and a felt wall with a Dhaka pattern. Open office: 20 " +
      "desks in five groups and a corner with two sofas, along a glass front to the street. " +
      "Meeting room: a table for ten and a screen, behind a glass wall. Manager's room: a desk, two " +
      "visitor chairs and a bookcase. Pantry: a counter with a sink, a fridge and two round tables. " +
      "Two bathrooms and a room for storage and the server. " +
      "Scan-style sample, made in Blender, not a real scan or a real property. " +
      "Sample listing for testing.",
  },
  {
    seller: "sita",
    type: RENT,
    district: "Bhaktapur",
    title: "Family flat in Suryabinayak",
    address: "Suryabinayak-4",
    price: 22000,
    bedrooms: 3,
    bathrooms: 2,
    areaSqft: 1200,
    floors: 1,
    scan: SCHEDULED,
  },
  {
    seller: "sita",
    type: SALE,
    district: "Kathmandu",
    title: "Apartment in Sanepa Heights",
    address: "Sanepa, Lalitpur border",
    price: 21000000,
    bedrooms: 3,
    bathrooms: 2,
    areaSqft: 1350,
    floors: 1,
    scan: CANCELLED,
  },
  {
    seller: "hari",
    type: SALE,
    district: "Kaski",
    title: "Hotel building in Pokhara",
    address: "Baidam, Pokhara",
    price: 95000000,
    bedrooms: 12,
    bathrooms: 12,
    areaSqft: 9000,
    floors: 6,
    scan: SCANNED,
  },
  {
    seller: "hari",
    type: SHORT_STAY,
    district: "Kaski",
    title: "Cottage near Sarangkot",
    address: "Sarangkot Road, Pokhara-18",
    lat: 28.2503,
    lng: 83.9425,
    price: 28000,
    bedrooms: 2,
    bathrooms: 1,
    areaSqft: 800,
    floors: 2,
    northOffsetDegrees: 180,
    // A demo home made in Blender (see TOUR_BY_KIND), not scanned by our team: no scan request,
    // so it never gets the "verified tour" badge. Its photos are renders of the same model.
    description:
      "Small round cottage of natural stone with a slate roof, about 74 m² (800 sq ft) on two " +
      "floors, in a walled garden with a slate terrace. Ground floor: one open room with the sofa " +
      "corner, the dining table and the kitchen, and a bathroom with a slate-tiled shower. First " +
      "floor: two bedrooms, a landing and a wooden balcony with a view of the Annapurna range. The " +
      "lake is seen from the garden. " +
      "Scan-style sample, made in Blender, not a real scan or a real property. " +
      "Sample listing for testing.",
    scan: null,
  },
  {
    seller: "hari",
    type: SHORT_STAY,
    district: "Chitwan",
    title: "Jungle lodge in Sauraha",
    address: "Sauraha, Chitwan",
    price: 6000,
    bedrooms: 1,
    bathrooms: 1,
    areaSqft: 500,
    floors: 1,
    scan: PENDING,
  },
  {
    seller: "hari",
    type: SALE,
    district: "Chitwan",
    title: "Farm house in Bharatpur",
    address: "Bharatpur-10",
    // A map point in Bharatpur-10 (an area, not a house) so "What's nearby" has places: the middle
    // of the district is the national park
    lat: 27.6696,
    lng: 84.4262,
    price: 18500000,
    bedrooms: 4,
    bathrooms: 3,
    areaSqft: 3850,
    floors: 2,
    // A demo home made in Blender (see TOUR_BY_KIND), not scanned by our team: no scan request,
    // so it never gets the "verified tour" badge. Its photos are renders of the same model.
    scan: null,
    description:
      "Clay and timber farm house of about 358 m² (3,850 sq ft) round a stone courtyard with a " +
      "lotus pond, with a tiled roof and a veranda on all four sides. Ground floor: an open front " +
      "hall with the dining table, a living hall up to the roof timbers, a family sitting room, a " +
      "kitchen, the master bedroom with its bathroom, a guest bedroom, a second bathroom, a " +
      "washroom, a prayer room and a store. Loft: two bedrooms and an open balcony between them. " +
      "Bamboo lookout tower, vegetable beds and banana plants. " +
      "Scan-style sample, made in Blender, not a real scan or a real property. " +
      "Sample listing for testing.",
  },
  {
    seller: "ram",
    type: SALE,
    district: "Lalitpur",
    title: "Modern eco house in Jhamsikhel",
    address: "Jhamsikhel, Lalitpur",
    // A map point in Jhamsikhel (an area, not a house) so "What's nearby" has places
    lat: 27.6795,
    lng: 85.3075,
    price: 79500000,
    bedrooms: 4,
    bathrooms: 3,
    areaSqft: 3100,
    floors: 2,
    // A demo home made in Blender (see TOUR_BY_KIND), not scanned by our team: no scan request,
    // so it never gets the "verified tour" badge. Its photos are renders of the same model.
    scan: null,
    description:
      "Two-storey modern tropical house of about 288 m² (3,100 sq ft) on a walled plot. " +
      "Bright, airy interiors: white walls, pale oak herringbone floors and a white kitchen. " +
      "Ground floor: an entrance foyer with a tall pivot door, a double-height living room with " +
      "full-height glass and an oak-slat TV wall, an open kitchen with an island, a dining area " +
      "opening onto a back deck with a pergola, a guest bedroom, a powder room and a laundry. " +
      "Upstairs: the master bedroom with a balcony, a long glass wardrobe and an en-suite, two more " +
      "bedrooms, a shared bathroom and a family lounge overlooking the living room. Attached " +
      "garage and a covered parking space, behind a front wall with a walk gate and a double gate " +
      "for cars. Eco features: three rooftop solar panels, rainwater " +
      "harvesting into a 5,000 L tank, an EV charger, vegetable beds and a compost bin. " +
      "Sample listing for testing.",
  },
  {
    seller: "sita",
    type: SALE,
    district: "Lalitpur",
    title: "Carved brick Nepali house in Bungamati",
    address: "Bungamati, Lalitpur",
    // A map point in Bungamati (an area, not a house) so "What's nearby" has places
    lat: 27.6295,
    lng: 85.3035,
    price: 78000000,
    bedrooms: 4,
    bathrooms: 4,
    areaSqft: 4050,
    floors: 3,
    // A demo home made in Blender (see TOUR_BY_KIND), not scanned by our team: no scan request,
    // so it never gets the "verified tour" badge. Its photos are renders of the same model.
    scan: null,
    description:
      "Three-storey modern Nepali house of about 376 m² (4,050 sq ft) in red brick with carved " +
      "timber windows, bay windows, struts and tiled roofs, on a walled plot. Ground floor: a " +
      "carved porch, a foyer, a double-height living room with a timber stair, an open kitchen and " +
      "dining area opening onto a back deck with a pergola, a guest bedroom, a bathroom and a " +
      "utility room. First floor: the master bedroom with a balcony and an en-suite, a second " +
      "bedroom, a bathroom and a lounge. Top floor: a fourth bedroom, a second lounge and a roof " +
      "terrace. Carport with a green roof, solar panels, a rainwater tank and vegetable beds. " +
      "Scan-style sample, made in Blender, not a real scan or a real property. " +
      "Sample listing for testing.",
  },
];

// Bookings: title of the listing, who booked, what.
const BOOKINGS = [
  {
    listing: "Modern eco house in Jhamsikhel",
    user: "gita",
    kind: BOOKING_KIND.VIEWING,
    inDays: 3,
    viewingTime: VIEWING_TIME.MORNING,
    status: BOOKING_STATUS.REQUESTED,
    message: "There will be three of us.",
  },
  {
    listing: "Office floor in Pulchowk",
    user: "bikash",
    kind: BOOKING_KIND.VIEWING,
    inDays: 5,
    viewingTime: VIEWING_TIME.MIDDAY,
    status: BOOKING_STATUS.CONFIRMED,
    message: "Is parking included?",
  },
  {
    listing: "Carved brick Nepali house in Bungamati",
    user: "anita",
    kind: BOOKING_KIND.VIEWING,
    inDays: 2,
    viewingTime: VIEWING_TIME.AFTERNOON,
    status: BOOKING_STATUS.DECLINED,
    message: null,
  },
  {
    listing: "Thamel studio for travellers",
    user: "gita",
    kind: BOOKING_KIND.STAY,
    inDays: 10,
    nights: 2,
    status: BOOKING_STATUS.REQUESTED,
    message: "Two adults, arriving by bus.",
  },
  {
    listing: "Thamel studio for travellers",
    user: "bikash",
    kind: BOOKING_KIND.STAY,
    inDays: 14,
    nights: 3,
    status: BOOKING_STATUS.CONFIRMED,
    message: null,
  },
  {
    listing: "Thamel studio for travellers",
    user: "anita",
    kind: BOOKING_KIND.STAY,
    inDays: 20,
    nights: 1,
    status: BOOKING_STATUS.CANCELLED,
    message: "Sorry, plans changed.",
  },
];

// Chats: title of the listing, buyer, then messages alternating buyer / seller.
const CHATS = [
  {
    listing: "Modern eco house in Jhamsikhel",
    buyer: "gita",
    messages: [
      "Hello, is the price negotiable?",
      "A little. Come and see it first.",
      "Great, I booked a viewing.",
    ],
  },
  {
    listing: "Thamel studio for travellers",
    buyer: "bikash",
    messages: ["Does the room have hot water?", "Yes, solar and electric."],
  },
  {
    listing: "Carved brick Nepali house in Bungamati",
    buyer: "anita",
    messages: ["How old is the house?", "It was built in 2080 BS.", "Thanks!"],
  },
];

// ---------- helpers ----------

function listingStatusFor(scan) {
  if (scan === PUBLISHED) return LISTING_STATUS.LIVE;
  if (scan === PENDING || scan === SCHEDULED || scan === SCANNED) {
    return LISTING_STATUS.AWAITING_SCAN;
  }
  if (scan === CANCELLED) return LISTING_STATUS.DRAFT;
  // No scan request: some are live without a tour so search has plenty to show
  return LISTING_STATUS.LIVE;
}

// Date `days` from today as "YYYY-MM-DD"
function dateIn(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Small fixed offset so listings in one district don't sit on the same point
function nearby([lat, lng], i) {
  return [lat + ((i % 5) - 2) * 0.008, lng + ((i % 3) - 1) * 0.01];
}

// Photos are stored in the project (server/db/seed-assets/listings/<slug>/1.jpg, 2.jpg, 3.jpg and
// so on, at least three, 1 = cover; credits in seed-photos.js) and copied to where uploaded photos live,
// server/uploads/listings/<listing id>/, so the demo works offline.
const SEED_PHOTOS_DIR = path.resolve(import.meta.dirname, "seed-assets/listings");
// The same folder as the server's (UPLOADS_DIR in src/config/env.js)
const UPLOADED_LISTINGS_DIR = path.resolve(
  process.env.UPLOADS_DIR || path.join(import.meta.dirname, "../uploads"),
  "listings",
);
const FEWEST_PHOTOS = 3;

const slugOf = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Copies the listing's photos and returns their URLs, in order (the first is the cover)
function copyPhotos(listing, listingId) {
  const from = path.join(SEED_PHOTOS_DIR, slugOf(listing.title));
  const to = path.join(UPLOADED_LISTINGS_DIR, String(listingId));
  fs.mkdirSync(to, { recursive: true });
  const urls = [];
  for (let n = 1; fs.existsSync(path.join(from, `${n}.jpg`)); n++) {
    fs.copyFileSync(path.join(from, `${n}.jpg`), path.join(to, `${n}.jpg`));
    urls.push(`/uploads/listings/${listingId}/${n}.jpg`);
  }
  if (urls.length < FEWEST_PHOTOS) throw new Error(`Missing seed photos in ${from}`);
  return urls;
}

// ---------- seeding ----------

async function seed(client) {
  // Empty everything and restart ids at 1
  await client.query(
    `TRUNCATE messages, conversations, bookings, scan_requests, listing_images, listings,
              otp_codes, users RESTART IDENTITY CASCADE`,
  );

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const userId = {};
  for (const user of USERS) {
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_verified)
       VALUES ($1, $2, $3, $4, $5, true) RETURNING id`,
      [
        user.fullName,
        user.email,
        "98" + String(10000000 + USERS.indexOf(user)),
        passwordHash,
        user.role,
      ],
    );
    userId[user.key] = rows[0].id;
  }

  // Start with no listing photos on disk, so old test uploads don't pile up.
  // Only listings/: uploaded 3D tours in uploads/tours/ are left alone.
  fs.rmSync(UPLOADED_LISTINGS_DIR, { recursive: true, force: true });

  const listingIds = {}; // title -> id
  const districtCount = {};
  for (const [i, listing] of LISTINGS.entries()) {
    if (!DISTRICTS.includes(listing.district))
      throw new Error(`Unknown district ${listing.district}`);
    districtCount[listing.district] = (districtCount[listing.district] ?? 0) + 1;
    const [lat, lng] =
      listing.lat !== undefined
        ? [listing.lat, listing.lng]
        : nearby(DISTRICT_CENTRE[listing.district], districtCount[listing.district]);

    const { rows } = await client.query(
      `INSERT INTO listings (seller_id, title, description, type, status, price, district, address,
                             lat, lng, bedrooms, bathrooms, area_sqft, floors, tour_url, is_sample, created_at,
                             north_offset_degrees)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, true,
               now() - make_interval(days => $16), $17)
       RETURNING id`,
      [
        userId[listing.seller],
        listing.title,
        listing.description ??
          `${listing.title}. Sample listing for testing. ${listing.bedrooms} ${listing.bedrooms === 1 ? "bedroom" : "bedrooms"}, ${listing.areaSqft} sq ft.`,
        listing.type,
        listingStatusFor(listing.scan),
        listing.price,
        listing.district,
        listing.address,
        lat,
        lng,
        listing.bedrooms,
        listing.bathrooms,
        listing.areaSqft,
        listing.floors,
        listingStatusFor(listing.scan) === LISTING_STATUS.LIVE
          ? TOUR_BY_KIND[TOUR_KIND[listing.title]]
          : null,
        LISTINGS.length - i, // older listings first
        listing.northOffsetDegrees ?? null,
      ],
    );
    const listingId = rows[0].id;
    listingIds[listing.title] = listingId;
    await addSampleFacts(client, listingId, listing.title);

    for (const [position, url] of copyPhotos(listing, listingId).entries()) {
      await client.query(
        "INSERT INTO listing_images (listing_id, url, position) VALUES ($1, $2, $3)",
        [listingId, url, position],
      );
    }

    if (listing.scan) {
      await client.query(
        `INSERT INTO scan_requests (listing_id, seller_id, preferred_date, scheduled_for, notes, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          listingId,
          userId[listing.seller],
          dateIn(7 + i),
          listing.scan === PENDING || listing.scan === CANCELLED
            ? null
            : `${dateIn(5 + i)}T10:00:00+05:45`,
          "Call 30 minutes before arriving.",
          listing.scan,
        ],
      );
    }
  }

  for (const booking of BOOKINGS) {
    await client.query(
      // Stays: priced like the API does (nights x nightly price) and not paid yet
      `INSERT INTO bookings (listing_id, user_id, kind, date, check_out, message, status,
                            total_price, payment_status, viewing_time)
       VALUES ($1, $2, $3, $4::date, $5::date, $6, $7,
               ($5::date - $4::date) * (SELECT price FROM listings WHERE id = $1),
               CASE WHEN $3 = 'stay' THEN 'unpaid' END, $8)`,
      [
        listingIds[booking.listing],
        userId[booking.user],
        booking.kind,
        dateIn(booking.inDays),
        booking.kind === BOOKING_KIND.STAY ? dateIn(booking.inDays + booking.nights) : null,
        booking.message,
        booking.status,
        booking.viewingTime ?? null,
      ],
    );
  }

  for (const chat of CHATS) {
    const { seller } = LISTINGS.find((listing) => listing.title === chat.listing);
    const sellerId = userId[seller];
    const buyerId = userId[chat.buyer];
    const { rows } = await client.query(
      `INSERT INTO conversations (listing_id, buyer_id, seller_id) VALUES ($1, $2, $3) RETURNING id`,
      [listingIds[chat.listing], buyerId, sellerId],
    );
    for (const [i, body] of chat.messages.entries()) {
      await client.query(
        `INSERT INTO messages (conversation_id, sender_id, body, created_at)
         VALUES ($1, $2, $3, now() - make_interval(mins => $4))`,
        [rows[0].id, i % 2 === 0 ? buyerId : sellerId, body, (chat.messages.length - i) * 10],
      );
    }
  }
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("BEGIN");
  await seed(client);
  await client.query("COMMIT");
} catch (err) {
  await client.query("ROLLBACK");
  console.error("Seeding failed, nothing was changed:", err.message);
  process.exitCode = 1;
}
await client.end();

if (!process.exitCode) {
  console.log(
    `\nSeeded ${USERS.length} users, ${LISTINGS.length} listings, ${BOOKINGS.length} bookings, ${CHATS.length} chats.`,
  );
  console.log(`Test accounts (password for all: ${PASSWORD})`);
  console.table(USERS.map(({ email, role, fullName }) => ({ email, role, name: fullName })));
}
