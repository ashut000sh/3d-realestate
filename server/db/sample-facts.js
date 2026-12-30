// Property facts for the sample listings. INVENTED for demonstration: the website shows them as
// "Sample facts" (listings.sample_facts). A few are left out on purpose, to show "Not provided".
// db/seed.js uses them. To add them to a database that already has the sample listings, without
// emptying anything:   npm run db:sample-facts -w server
// That only touches listings with one of these titles, a test seller and no facts yet (or sample facts
// from before land area, furnishing and amenities existed).
import { pathToFileURL } from "node:url";
import pg from "pg";
import { FACING, FURNISHING, ROAD_TYPE, WATER_SUPPLY } from "@realestate/shared";

const { BLACKTOPPED, GRAVEL, EARTHEN } = ROAD_TYPE;
const { MUNICIPAL, WELL, BORING, TANKER } = WATER_SUPPLY;
const { UNFURNISHED, SEMI_FURNISHED, FURNISHED } = FURNISHING;
const { NORTH, NORTH_EAST, EAST, SOUTH_EAST, SOUTH, SOUTH_WEST, WEST, NORTH_WEST } = FACING;

const facts = (
  roadWidthFt,
  roadType,
  waterSupply,
  facing,
  yearBuiltBs,
  carParking,
  bikeParking,
) => ({
  roadWidthFt,
  roadType,
  waterSupply,
  facing,
  yearBuiltBs,
  carParking,
  bikeParking,
});

// Listing title -> road width (ft), road type, water supply, facing, year built (BS), cars, bikes
export const SAMPLE_FACTS = {
  "Furnished studio apartment, Thamel": facts(
    10,
    BLACKTOPPED,
    [MUNICIPAL, TANKER],
    null,
    null,
    0,
    2,
  ),
  "Detached bungalow, Bhaisepati": facts(
    20,
    BLACKTOPPED,
    [MUNICIPAL, BORING],
    SOUTH_EAST,
    2076,
    2,
    4,
  ),
  "Furnished office floor, Pulchowk": facts(26, BLACKTOPPED, [BORING, TANKER], WEST, 2068, 4, 20),
  "Family apartment, Suryabinayak": facts(13, BLACKTOPPED, [BORING], NORTH_EAST, 2072, 1, 2),
  "Three-bedroom apartment, Sanepa": facts(
    20,
    BLACKTOPPED,
    [MUNICIPAL, BORING],
    NORTH_WEST,
    2074,
    1,
    2,
  ),
  "Hotel building, Pokhara": facts(26, BLACKTOPPED, [MUNICIPAL, BORING], SOUTH_WEST, 2069, 8, 20),
  "Stone cottage with Annapurna view, Sarangkot": facts(10, GRAVEL, [TANKER], NORTH, 2070, 1, 2),
  "Jungle lodge, Sauraha": facts(13, GRAVEL, [BORING], EAST, null, 3, 5),
  "Traditional courtyard farmhouse, Bharatpur": facts(
    16,
    EARTHEN,
    [WELL, BORING],
    EAST,
    2059,
    2,
    4,
  ),
  "Contemporary eco residence, Jhamsikhel": facts(
    16,
    BLACKTOPPED,
    [MUNICIPAL, BORING],
    SOUTH,
    2079,
    2,
    2,
  ),
  "Nepali-style brick residence, Bungamati": facts(
    16,
    BLACKTOPPED,
    [MUNICIPAL, BORING],
    SOUTH,
    2080,
    1,
    3,
  ),
};

const home = (landAreaSqft, furnishing, amenities) => ({
  landAreaSqft,
  furnishing,
  amenities: amenities.split(" "),
});

// Listing title -> land area (sq ft; null for a flat or a room), furnishing, amenities (AMENITY_LABEL).
// The homes with a 3D model or a long description have what is in it, and the land of the houses in
// Jhamsikhel and Bungamati is the size of their modelled plots.
const SAMPLE_HOMES = {
  "Furnished studio apartment, Thamel": home(null, FURNISHED, "hot_water internet"),
  "Detached bungalow, Bhaisepati": home(
    3423,
    UNFURNISHED,
    "living_room kitchen dining_room puja_room laundry store_room balcony terrace garden garage water_tank security_camera",
  ),
  "Furnished office floor, Pulchowk": home(
    null,
    FURNISHED,
    "lift internet security_camera power_backup",
  ),
  "Family apartment, Suryabinayak": home(
    null,
    UNFURNISHED,
    "living_room kitchen dining_room balcony water_tank",
  ),
  "Three-bedroom apartment, Sanepa": home(
    null,
    SEMI_FURNISHED,
    "living_room kitchen dining_room balcony lift internet security_camera power_backup",
  ),
  "Hotel building, Pokhara": home(
    5476,
    SEMI_FURNISHED,
    "kitchen dining_room laundry terrace lift hot_water water_tank internet security_camera power_backup",
  ),
  "Stone cottage with Annapurna view, Sarangkot": home(
    1369,
    SEMI_FURNISHED,
    "living_room kitchen balcony garden",
  ),
  "Jungle lodge, Sauraha": home(null, FURNISHED, "dining_room garden hot_water internet"),
  "Traditional courtyard farmhouse, Bharatpur": home(
    14580,
    FURNISHED,
    "living_room kitchen dining_room puja_room store_room balcony garden",
  ),
  "Contemporary eco residence, Jhamsikhel": home(
    7670,
    FURNISHED,
    "living_room kitchen dining_room laundry balcony terrace garden garage air_conditioning water_tank solar_power rainwater ev_charger",
  ),
  "Nepali-style brick residence, Bungamati": home(
    7790,
    FURNISHED,
    "living_room kitchen dining_room laundry balcony terrace garden solar_power rainwater",
  ),
};

// Writes the facts of one sample listing. Returns false if the listing is not a sample one.
export async function addSampleFacts(client, listingId, title) {
  if (!SAMPLE_FACTS[title]) return false;
  const sample = { ...SAMPLE_FACTS[title], ...SAMPLE_HOMES[title] };
  await client.query(
    `UPDATE listings
        SET road_width_ft = $2, road_type = $3, water_supply = $4, facing = $5,
            year_built_bs = $6, car_parking = $7, bike_parking = $8, land_area_sqft = $9,
            furnishing = $10, amenities = $11, sample_facts = true
      WHERE id = $1`,
    [listingId, ...Object.values(sample)],
  );
  return true;
}

// Run by itself: fill in the sample listings that are already in the database
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const { rows } = await client.query(
    `SELECT l.id, l.title FROM listings l JOIN users u ON u.id = l.seller_id
      WHERE l.title = ANY($1) AND u.email LIKE '%@aawas.com'
        AND num_nonnulls(l.land_area_sqft, l.furnishing, l.amenities) = 0
        AND (l.sample_facts
             OR num_nonnulls(l.road_width_ft, l.road_type, l.water_supply, l.facing,
                             l.year_built_bs, l.car_parking, l.bike_parking) = 0)`,
    [Object.keys(SAMPLE_FACTS)],
  );
  for (const { id, title } of rows) await addSampleFacts(client, id, title);
  console.log(`Sample facts added to ${rows.length} sample listings`);
  await client.end();
}
