-- The part of the day that suits a visitor for a viewing. The values match VIEWING_TIME in
-- shared/constants.js. NULL for stays, and for viewings that were booked before we asked.
ALTER TABLE bookings
  ADD COLUMN viewing_time TEXT CHECK (viewing_time IN ('morning', 'midday', 'afternoon'));
