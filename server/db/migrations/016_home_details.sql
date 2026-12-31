-- Land area, furnishing and amenities of a home (the "Overview" and "Amenities" of its page).
-- All optional. NULL = the seller has not said.
-- The allowed values and limits match PROPERTY_FACTS, FURNISHING and AMENITY in shared/constants.js.
-- Like the facts of 013_property_facts.sql they are invented where sample_facts is true.
ALTER TABLE listings
  ADD COLUMN land_area_sqft INT CHECK (land_area_sqft BETWEEN 50 AND 10000000), -- area_sqft is the built-up area
  ADD COLUMN furnishing     TEXT CHECK (furnishing IN ('unfurnished', 'semi_furnished', 'furnished')),
  -- Several are allowed. Never an empty list: that is NULL.
  ADD COLUMN amenities      TEXT[] CHECK (
    cardinality(amenities) > 0
    AND amenities <@ ARRAY[
      'living_room', 'kitchen', 'dining_room', 'puja_room', 'study', 'laundry', 'store_room',
      'balcony', 'terrace', 'garden', 'garage', 'swimming_pool', 'lift', 'air_conditioning',
      'hot_water', 'water_tank', 'internet', 'security_camera', 'power_backup', 'solar_power',
      'rainwater', 'ev_charger', 'earthquake_resistant'
    ]
  );
