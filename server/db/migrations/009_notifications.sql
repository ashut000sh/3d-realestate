-- In-app notifications (the bell in the navbar) and the "Email me" switch in Account settings.
CREATE TABLE notifications (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,          -- NOTIFICATION_KIND in shared/constants.js
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  link        TEXT,                   -- app path to open, e.g. /bookings
  read_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_created_idx ON notifications (user_id, created_at DESC);

-- Email a copy of each notification (and new chat messages while away). On by default.
ALTER TABLE users ADD COLUMN email_notifications BOOLEAN NOT NULL DEFAULT true;
