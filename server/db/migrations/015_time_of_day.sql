-- Time of day in the 3D tour (client/src/pages/Tour/tourLight.js).
ALTER TABLE listings
  -- Which way the house stands: degrees clockwise, seen from above, from the 3D model's -Z axis to
  -- true north. NULL = the seller has not said it, the sunlight is approximate then.
  ADD COLUMN north_offset_degrees SMALLINT CHECK (north_offset_degrees BETWEEN 0 AND 359),
  -- An optional second file of a scan whose light is painted in: the same model with plain colours,
  -- so that sun and shadows can be simulated. NULL = there is none.
  ADD COLUMN tour_lit_url TEXT;
