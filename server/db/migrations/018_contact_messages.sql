-- What people write to the Aawas team on the Contact page. An admin answers by email.
-- user_id is only set for somebody who was logged in, and becomes NULL if the account is deleted.
CREATE TABLE contact_messages (
  id           SERIAL PRIMARY KEY,
  user_id      INT REFERENCES users(id) ON DELETE SET NULL,
  full_name    TEXT NOT NULL,
  email        TEXT NOT NULL,
  -- The values match CONTACT_TOPIC in shared/constants.js
  topic        TEXT NOT NULL CHECK (topic IN ('home', 'owner', 'tour', 'account', 'privacy', 'other')),
  message      TEXT NOT NULL,
  answered_at  TIMESTAMPTZ, -- NULL = still waiting for an answer
  answered_by  INT REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX contact_messages_waiting_idx ON contact_messages (created_at) WHERE answered_at IS NULL;
