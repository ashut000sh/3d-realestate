// Every frontend URL lives here. Never type a path like "/login" anywhere else:
// use ROUTES.LOGIN, and for paths with :id use buildRoute(ROUTES.LISTING, { id }).
export const ROUTES = {
  SPLASH: "/",
  ONBOARDING: "/welcome",
  SIGNUP: "/signup",
  LOGIN: "/login",
  OTP: "/verify",
  FORGOT_PASSWORD: "/forgot-password",
  ACCOUNT: "/account",
  HOME: "/home",
  SEARCH: "/search",
  LISTING: "/listings/:id",
  TOUR: "/listings/:id/tour",
  COMPARE: "/compare",
  MORTGAGE: "/mortgage", // home loan calculator, optional ?price=
  BOOKING: "/listings/:id/book",
  CHAT: "/chat",
  SAVED: "/saved",
  MY_BOOKINGS: "/bookings",
  // Khalti / eSewa send guests back here. The server builds these URLs too
  // (payments.service.js returnUrl): keep them the same.
  PAYMENT_RETURN: "/payment/:provider",
  // The buttons in the "still available?" emails open this page. The server builds these URLs too
  // (notifications.service.js PATHS.stillAvailable): keep them the same.
  STILL_AVAILABLE: "/still-available",
  ABOUT: "/about",
  HELP: "/help",
  CONTACT: "/contact", // optional ?topic= (CONTACT_TOPIC)
  PRIVACY: "/privacy",
  SCAN_REQUEST: "/sell/scan-request",
  MY_LISTINGS: "/sell/listings",
  ADMIN: "/admin",
  NOT_FOUND: "*",
};

export function buildRoute(pattern, params = {}) {
  return pattern.replace(/:(\w+)/g, (_, key) => encodeURIComponent(params[key]));
}

// Some pages have parts. The address says which one is open, and which tab inside it:
//   withView(ROUTES.ADMIN, "scans", "scanned")  ->  "/admin?view=scans&tab=scanned"
export function withView(path, view, tab) {
  return `${path}?${new URLSearchParams({ view, ...(tab && { tab }) })}`;
}
