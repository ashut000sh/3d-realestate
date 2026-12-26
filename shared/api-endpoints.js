// Every backend URL lives here. The SERVER registers routes with these strings
// and the CLIENT calls them with the same strings, so they can never disagree.
// For paths with :id use buildPath(API.LISTINGS.ONE, { id: 5 }).
// Request/response shapes for each one: docs/API.md
export const API = {
  AUTH: {
    SIGNUP: "/api/auth/signup",
    VERIFY_OTP: "/api/auth/verify-otp",
    RESEND_OTP: "/api/auth/resend-otp",
    LOGIN: "/api/auth/login",
    DEMO_LOGIN: "/api/auth/demo-login", // only on a demo server (DEMO_BUYER, DEMO_SELLER)
    ME: "/api/auth/me", // GET who am I · PATCH update my profile
    FORGOT_PASSWORD: "/api/auth/forgot-password",
    RESET_PASSWORD: "/api/auth/reset-password",
    CHANGE_PASSWORD: "/api/auth/change-password",
  },
  LISTINGS: {
    LIST: "/api/listings",
    COMPARE: "/api/listings/compare",
    SUGGEST: "/api/listings/suggest", // ?q= while somebody types
    BY_IDS: "/api/listings/by-ids", // ?ids=7,3,12
    MINE: "/api/listings/mine",
    MINE_STATS: "/api/listings/mine/stats",
    ONE: "/api/listings/:id",
    CREATE: "/api/listings",
    UPDATE: "/api/listings/:id",
    UPLOAD_IMAGES: "/api/listings/:id/images",
    SIMILAR: "/api/listings/:id/similar",
    NEARBY: "/api/listings/:id/nearby",
    AVAILABILITY: "/api/listings/:id/availability",
    RECORD_VIEW: "/api/listings/:id/views",
    WALKING_ROUTE: "/api/listings/:id/route", // ?lat=&lng= of the destination
  },
  STILL_AVAILABLE: {
    ANSWER: "/api/listings/:id/still-available", // owner seller, from the dashboard
    // The link in a reminder email: no login, the signed token says which listing it is about
    LINK_CHECK: "/api/still-available/check", // what is this link about? Changes nothing
    LINK_ANSWER: "/api/still-available/answer",
  },
  SCANS: {
    CREATE: "/api/scan-requests",
    MINE: "/api/scan-requests/mine",
    UPDATE_STATUS: "/api/scan-requests/:id/status",
    UPLOAD_TOUR: "/api/scan-requests/:id/tour",
    UPLOAD_LIT_TOUR: "/api/scan-requests/:id/tour/lit", // the second file for the time of day
  },
  BOOKINGS: {
    CREATE: "/api/bookings",
    MINE: "/api/bookings/mine",
    UPDATE_STATUS: "/api/bookings/:id/status",
  },
  CHAT: {
    CONVERSATIONS: "/api/chat/conversations",
    START: "/api/chat/conversations",
    MESSAGES: "/api/chat/conversations/:id/messages",
  },
  SAVED: {
    LIST: "/api/saved",
    IDS: "/api/saved/ids",
    ADD: "/api/saved",
    REMOVE: "/api/saved/:listingId",
  },
  SAVED_SEARCHES: {
    LIST: "/api/saved-searches",
    CREATE: "/api/saved-searches",
    UPDATE: "/api/saved-searches/:id", // rename, alerts on/off
    REMOVE: "/api/saved-searches/:id",
  },
  PAYMENTS: {
    START: "/api/bookings/:id/pay", // guest: { provider } -> where to send the browser
    VERIFY: "/api/payments/verify", // guest, back from Khalti/eSewa
    MARK_REFUNDED: "/api/admin/bookings/:id/refunded", // admin, after refunding by hand
  },
  REPORTS: {
    CREATE: "/api/listings/:id/report", // logged in
    LIST: "/api/admin/reports", // admin, ?status=open|resolved
    RESOLVE: "/api/admin/reports/:id", // admin
  },
  CONTACT: {
    SEND: "/api/contact", // open to everyone
    LIST: "/api/admin/messages", // admin, ?status=waiting|answered
    ANSWERED: "/api/admin/messages/:id", // admin
  },
  NOTIFICATIONS: {
    LIST: "/api/notifications", // -> { notifications, unread }
    READ_ALL: "/api/notifications/read-all",
    READ_ONE: "/api/notifications/:id/read",
  },
  ADMIN: {
    STATS: "/api/admin/stats",
    SCAN_QUEUE: "/api/admin/scan-requests",
    USERS: "/api/admin/users",
    VERIFY_SELLER: "/api/admin/users/:id/verify-seller",
    UNVERIFY_SELLER: "/api/admin/users/:id/unverify-seller",
    INSIGHTS: "/api/admin/insights",
    BOOKINGS: "/api/admin/bookings",
    LISTINGS: "/api/admin/listings", // ?filter=unconfirmed|off_market|all
  },
};

// Not under /api: tiny HTML pages with link-preview tags (WhatsApp, Facebook...) that then
// send people on to the website. Served by the API server.
export const SHARE = {
  LISTING: "/share/listings/:id", // ?view=tour opens the 3D tour (&time=evening)
};

export function buildPath(pattern, params = {}) {
  return pattern.replace(/:(\w+)/g, (_, key) => encodeURIComponent(params[key]));
}
