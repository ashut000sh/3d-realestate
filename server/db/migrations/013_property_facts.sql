-- Property facts: what buyers in Nepal ask first (road, water, facing, age, parking).
-- All optional. NULL = the seller has not said; the website shows "Not provided".
-- The allowed values and limits match PROPERTY_FACTS, ROAD_TYPE, WATER_SUPPLY and FACING
-- in shared/constants.js. The API also checks that the year is not in the future.
ALTER TABLE listings
  ADD COLUMN road_width_ft NUMERIC(4, 1) CHECK (road_width_ft BETWEEN 1 AND 200),
  ADD COLUMN road_type     TEXT CHECK (road_type IN ('blacktopped', 'gravel', 'earthen')),
  -- Several are allowed. Never an empty list: that is NULL.
  ADD COLUMN water_supply  TEXT[] CHECK (
    cardinality(water_supply) > 0
    AND water_supply <@ ARRAY['municipal', 'well', 'boring', 'tanker']
  ),
  ADD COLUMN facing        TEXT CHECK (facing IN
    ('north', 'north_east', 'east', 'south_east', 'south', 'south_west', 'west', 'north_west')),
  ADD COLUMN year_built_bs INT CHECK (year_built_bs BETWEEN 1700 AND 2200), -- Bikram Sambat
  ADD COLUMN car_parking   INT CHECK (car_parking BETWEEN 0 AND 50),        -- 0 = no parking
  ADD COLUMN bike_parking  INT CHECK (bike_parking BETWEEN 0 AND 50),
  -- true = invented for a sample listing (db/sample-facts.js), so the website says so.
  -- The API sets it back to false as soon as the seller changes a fact.
  ADD COLUMN sample_facts  BOOLEAN NOT NULL DEFAULT false;
