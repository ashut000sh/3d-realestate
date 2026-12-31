-- "Is this home still available?": sellers confirm it now and then, else it leaves the search.
-- Existing listings count as confirmed today, so nothing is hidden suddenly.
ALTER TABLE listings
  ADD COLUMN last_confirmed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- A sample listing that comes with the website: its seller is never asked and it is never hidden
  ADD COLUMN is_sample BOOLEAN NOT NULL DEFAULT false;

UPDATE listings SET is_sample = true WHERE sample_facts OR tour_url LIKE '/tours/%';

-- Three new statuses (LISTING_STATUS in shared/constants.js). Only 'live' is in the search.
--   unconfirmed: hidden after 35 days without an answer     paused / closed: the seller's own choice
ALTER TABLE listings DROP CONSTRAINT listings_status_check;
ALTER TABLE listings ADD CONSTRAINT listings_status_check CHECK
  (status IN ('draft', 'awaiting_scan', 'live', 'unconfirmed', 'paused', 'closed', 'archived'));

CREATE INDEX listings_last_confirmed_idx ON listings (last_confirmed_at) WHERE status = 'live';

-- Every reminder that was sent, and the one-time link in its email.
-- confirmed_at is the listings.last_confirmed_at it asks about. The UNIQUE rule is what makes the
-- check safe to run twice: each reminder exists once for each time the home was confirmed.
CREATE TABLE availability_reminders (
  id            SERIAL PRIMARY KEY,
  listing_id    INT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  confirmed_at  TIMESTAMPTZ NOT NULL,
  stage         TEXT NOT NULL CHECK (stage IN ('first', 'second', 'hidden')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ NOT NULL,  -- the link in the email works until then
  used_at       TIMESTAMPTZ,           -- and only once
  UNIQUE (listing_id, confirmed_at, stage)
);
