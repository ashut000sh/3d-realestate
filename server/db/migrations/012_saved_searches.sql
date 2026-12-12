-- "Save this search": a user keeps a set of Search filters and can be told when a new home matches.
CREATE TABLE saved_searches (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  -- Only the filters that are set, as shared/search-filters.js reads them:
  -- { q, type, district, minPrice, maxPrice, minArea, verifiedSeller }
  filters     JSONB NOT NULL,
  alerts      BOOLEAN NOT NULL DEFAULT true, -- bell + email when a new home matches
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The same filters can't be saved twice by one person
CREATE UNIQUE INDEX saved_searches_user_filters_idx ON saved_searches (user_id, filters);

-- Which new homes a person was already told about, so a listing that goes live
-- again (for example after a new 3D scan) doesn't alert them twice
CREATE TABLE saved_search_alerts (
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id  INT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);
