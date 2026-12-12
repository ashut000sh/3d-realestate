-- "Report this listing": buyers flag a listing, an admin dismisses the report or hides the listing.
CREATE TABLE listing_reports (
  id           SERIAL PRIMARY KEY,
  listing_id   INT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  reporter_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason       TEXT NOT NULL CHECK (reason IN
                 ('wrong_info', 'not_available', 'fake', 'photos_mismatch', 'offensive', 'other')),
  details      TEXT,
  status       TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'dismissed', 'actioned')),
  resolved_at  TIMESTAMPTZ,
  resolved_by  INT REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One open report per person per listing
CREATE UNIQUE INDEX listing_reports_one_open_idx
  ON listing_reports (listing_id, reporter_id) WHERE status = 'open';
CREATE INDEX listing_reports_status_created_idx ON listing_reports (status, created_at);
