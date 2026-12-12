-- Forgot password + "log out everywhere" after a password change.
--
-- What a one-time code is for: 'verify' (the signup email) or 'reset' (forgot password).
-- A signup code can't reset a password, and a reset code can't verify an account.
ALTER TABLE otp_codes
  ADD COLUMN purpose TEXT NOT NULL DEFAULT 'verify' CHECK (purpose IN ('verify', 'reset'));

-- When the password last changed. Login tokens issued before it are refused, so changing or
-- resetting the password logs the account out on every other device.
ALTER TABLE users ADD COLUMN password_changed_at TIMESTAMPTZ;
