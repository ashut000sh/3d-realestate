-- Paying for short stays with Khalti or eSewa.
-- Flow: guest requests a stay -> host confirms -> guest pays -> paid.
-- Viewings are free: their payment columns stay NULL.

-- Price is fixed when the stay is requested: nights x the listing's nightly price at that time.
ALTER TABLE bookings ADD COLUMN total_price NUMERIC(14, 2);
-- unpaid -> paid; a paid stay that is cancelled -> refund_due -> refunded (admin, by hand)
ALTER TABLE bookings ADD COLUMN payment_status TEXT
  CHECK (payment_status IN ('unpaid', 'paid', 'refund_due', 'refunded'));
ALTER TABLE bookings ADD COLUMN paid_at TIMESTAMPTZ;

-- Stays made before this migration: price them now so they can be paid too.
UPDATE bookings b
   SET total_price = (b.check_out - b.date) * l.price,
       payment_status = 'unpaid'
  FROM listings l
 WHERE l.id = b.listing_id AND b.kind = 'stay' AND b.check_out IS NOT NULL;

-- Every attempt to pay. Several can exist per booking (closed tab, failed card...),
-- but only one can be completed.
CREATE TABLE payments (
  id                       SERIAL PRIMARY KEY,
  booking_id               INT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  user_id                  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider                 TEXT NOT NULL CHECK (provider IN ('khalti', 'esewa')),
  amount                   NUMERIC(14, 2) NOT NULL,      -- rupees
  status                   TEXT NOT NULL DEFAULT 'initiated'
                           CHECK (status IN ('initiated', 'completed', 'failed')),
  reference                TEXT NOT NULL UNIQUE,         -- Khalti pidx / eSewa transaction_uuid
  provider_transaction_id  TEXT,                         -- Khalti transaction_id / eSewa ref_id
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at             TIMESTAMPTZ
);
CREATE UNIQUE INDEX payments_one_completed_idx ON payments (booking_id) WHERE status = 'completed';
CREATE INDEX payments_booking_idx ON payments (booking_id);
