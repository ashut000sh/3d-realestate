// Property facts for the sample listings. INVENTED for demonstration: the website shows them as
// "Sample facts" (listings.sample_facts). A few are left out on purpose, to show "Not provided".
// db/seed.js uses them. To add them to a database that already has the sample listings, without
// emptying anything:   npm run db:sample-facts -w server
// That only touches listings with one of these titles, a test seller and no facts yet.
import { pathToFileURL } from "node:url";
import pg from "pg";
import { FACING, ROAD_TYPE, WATER_SUPPLY } from "@realestate/shared";

const { BLACKTOPPED, GRAVEL, EARTHEN } = ROAD_TYPE;
const { MUNICIPAL, WELL, BORING, TANKER } = WATER_SUPPLY;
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
  "3BHK house in Budhanilkantha": facts(13, BLACKTOPPED, [MUNICIPAL, BORING], SOUTH, 2071, 1, 3),
  "2BHK flat in Baluwatar": facts(20, BLACKTOPPED, [MUNICIPAL, TANKER], EAST, 2066, 1, 1),
  "Thamel studio for travellers": facts(10, BLACKTOPPED, [MUNICIPAL, TANKER], null, null, 0, 2),
  "Bungalow in Bhaisepati": facts(20, BLACKTOPPED, [MUNICIPAL, BORING], SOUTH_EAST, 2076, 2, 4),
  "Office floor in Pulchowk": facts(26, BLACKTOPPED, [BORING, TANKER], WEST, 2068, 4, 20),
  "Newari house in Patan": facts(8, GRAVEL, [MUNICIPAL, WELL], NORTH, 1985, 0, 1),
  "Heritage homestay near Durbar Square": facts(10, null, [MUNICIPAL, WELL], SOUTH, 1970, 0, 2),
  "Family flat in Suryabinayak": facts(13, BLACKTOPPED, [BORING], NORTH_EAST, 2072, 1, 2),
  "Land with small house in Thimi": facts(12, EARTHEN, [WELL], SOUTH_WEST, 2045, 1, 2),
  "Apartment in Sanepa Heights": facts(
    20,
    BLACKTOPPED,
    [MUNICIPAL, BORING],
    NORTH_WEST,
    2074,
    1,
    2,
  ),
  "Lakeside room with Phewa view": facts(16, BLACKTOPPED, [MUNICIPAL], WEST, null, 0, 2),
  "Hotel building in Pokhara": facts(26, BLACKTOPPED, [MUNICIPAL, BORING], SOUTH_WEST, 2069, 8, 20),
  "Cottage near Sarangkot": facts(10, GRAVEL, [TANKER], NORTH, 2070, 1, 2),
  "Jungle lodge in Sauraha": facts(13, GRAVEL, [BORING], EAST, null, 3, 5),
  "Farm house in Bharatpur": facts(16, EARTHEN, [WELL, BORING], EAST, 2059, 2, 4),
  "Modern eco house in Jhamsikhel": facts(16, BLACKTOPPED, [MUNICIPAL, BORING], SOUTH, 2079, 2, 2),
  "Newari brick house in Kirtipur": facts(12, BLACKTOPPED, [MUNICIPAL, WELL], EAST, 2064, 1, 2),
  "Modern Nepali house in Dhapakhel": facts(20, BLACKTOPPED, [BORING], SOUTH_EAST, 2078, 2, 4),
  "Carved brick Nepali house in Bungamati": facts(
    16,
    BLACKTOPPED,
    [MUNICIPAL, BORING],
    SOUTH,
    2080,
    1,
    3,
  ),
};

// Writes the facts of one sample listing. Returns false if the listing is not a sample one.
export async function addSampleFacts(client, listingId, title) {
  const sample = SAMPLE_FACTS[title];
  if (!sample) return false;
  await client.query(
    `UPDATE listings
        SET road_width_ft = $2, road_type = $3, water_supply = $4, facing = $5,
            year_built_bs = $6, car_parking = $7, bike_parking = $8, sample_facts = true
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
      WHERE l.title = ANY($1) AND u.email LIKE '%@test.com'
        AND num_nonnulls(l.road_width_ft, l.road_type, l.water_supply, l.facing, l.year_built_bs,
                         l.car_parking, l.bike_parking) = 0`,
    [Object.keys(SAMPLE_FACTS)],
  );
  for (const { id, title } of rows) await addSampleFacts(client, id, title);
  console.log(`Sample facts added to ${rows.length} sample listings`);
  await client.end();
}
