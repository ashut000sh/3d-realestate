// Every environment variable is read HERE and nowhere else. Missing one? Check server/.env.example.
const DEV_JWT_SECRET = "dev-only-secret";

const PORT = Number(process.env.PORT ?? 4000);
const trimSlash = (url) => url.replace(/\/+$/, "");

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  PORT,
  // The website (React app). Share links send visitors here.
  CLIENT_URL: trimSlash(process.env.CLIENT_URL ?? "http://localhost:5173"),
  // This API server as the public internet sees it. Used for absolute links in share previews
  // (og:image, og:url), which WhatsApp/Facebook must be able to download.
  PUBLIC_SERVER_URL: trimSlash(process.env.PUBLIC_SERVER_URL ?? `http://localhost:${PORT}`),
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  JWT_SECRET: process.env.JWT_SECRET ?? DEV_JWT_SECRET,
  SMTP_HOST: process.env.SMTP_HOST ?? "",
  SMTP_PORT: Number(process.env.SMTP_PORT ?? 587),
  SMTP_USER: process.env.SMTP_USER ?? "",
  SMTP_PASS: process.env.SMTP_PASS ?? "",
  // Walking routes on the Listing page: an OSRM server with a "foot" profile (no trailing slash)
  ROUTING_URL: (process.env.ROUTING_URL ?? "https://routing.openstreetmap.de/routed-foot").replace(
    /\/+$/,
    "",
  ),
  // Optional. Comma-separated Overpass API URLs, tried in order (nearby places on the Listing page)
  OVERPASS_URLS: process.env.OVERPASS_URLS ?? "",
};

// Payments for short stays. The defaults are Khalti's and eSewa's PUBLIC sandbox (test) merchants
// from their developer docs: no real money moves. They are used only outside production.
// A real deployment sets its own merchant keys in server/.env (see .env.example).
const IS_PRODUCTION = env.NODE_ENV === "production";
const sandbox = (value) => (IS_PRODUCTION ? "" : value);
env.KHALTI_SECRET_KEY =
  process.env.KHALTI_SECRET_KEY ?? sandbox("live_secret_key_68791341fdd94846a146f0457ff7b455");
env.KHALTI_API_URL = trimSlash(
  process.env.KHALTI_API_URL ??
    (IS_PRODUCTION ? "https://khalti.com/api/v2" : "https://dev.khalti.com/api/v2"),
);
env.ESEWA_PRODUCT_CODE = process.env.ESEWA_PRODUCT_CODE ?? sandbox("EPAYTEST");
env.ESEWA_SECRET_KEY = process.env.ESEWA_SECRET_KEY ?? sandbox("8gBm/:&EnhH.1/q");
env.ESEWA_FORM_URL =
  process.env.ESEWA_FORM_URL ??
  (IS_PRODUCTION
    ? "https://epay.esewa.com.np/api/epay/main/v2/form"
    : "https://rc-epay.esewa.com.np/api/epay/main/v2/form");
env.ESEWA_STATUS_URL =
  process.env.ESEWA_STATUS_URL ??
  (IS_PRODUCTION
    ? "https://epay.esewa.com.np/api/epay/transaction/status/"
    : "https://rc.esewa.com.np/api/epay/transaction/status/");

// Anyone who knows the secret can make login tokens for any account, including admin.
// The built-in one is public (it's in this file), so a real deployment must set its own.
if (
  env.NODE_ENV === "production" &&
  (!process.env.JWT_SECRET || env.JWT_SECRET === DEV_JWT_SECRET)
) {
  throw new Error(
    "Set JWT_SECRET in server/.env to a long random string before running in production",
  );
}
