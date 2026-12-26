// The site's menus in one place: the header, the phone menu and the side navigation on the
// user's own pages all read these lists, so they always show the same pages in the same order.
import { ROLES } from "@realestate/shared";
import { ROUTES, withView } from "./routes.js";

// count: which number (hooks/useCounts.js) shows next to the link
export const MAIN_LINKS = [
  { to: ROUTES.HOME, label: "Home", icon: "home" },
  { to: ROUTES.SEARCH, label: "Explore", icon: "search" },
  { to: ROUTES.COMPARE, label: "Compare", icon: "compare", count: "compare" },
  { to: ROUTES.CHAT, label: "Messages", icon: "chat", count: "unread" },
];

// The parts of the admin dashboard (pages/AdminDashboard)
const ADMIN_LINKS = [
  { to: ROUTES.ADMIN, label: "Overview", icon: "chart" },
  { to: withView(ROUTES.ADMIN, "scans"), label: "Scan requests", icon: "scan" },
  { to: withView(ROUTES.ADMIN, "listings"), label: "Listings", icon: "home" },
  { to: withView(ROUTES.ADMIN, "reports"), label: "Reports", icon: "flag" },
  { to: withView(ROUTES.ADMIN, "messages"), label: "Contact messages", icon: "mail" },
  { to: withView(ROUTES.ADMIN, "bookings"), label: "All bookings", icon: "calendar" },
  { to: withView(ROUTES.ADMIN, "people"), label: "People", icon: "users" },
];

const SELLER_LINKS = [
  { to: ROUTES.MY_LISTINGS, label: "My listings", icon: "home" },
  { to: withView(ROUTES.SCAN_REQUEST, "requests"), label: "Requests", icon: "bell" },
  { to: ROUTES.SCAN_REQUEST, label: "List your property", icon: "plus" },
];

const ACCOUNT_LINKS = [
  { to: ROUTES.MY_BOOKINGS, label: "My bookings", icon: "calendar" },
  { to: ROUTES.SAVED, label: "Saved homes", icon: "heart", count: "saved" },
  { to: ROUTES.ACCOUNT, label: "Account settings", icon: "user" },
];

// The logged-in user's own pages, in groups
export function accountGroups(role) {
  return [
    role === ROLES.ADMIN && { title: "Admin", links: ADMIN_LINKS },
    role === ROLES.SELLER && { title: "Selling", links: SELLER_LINKS },
    { title: "Your account", links: ACCOUNT_LINKS },
  ].filter(Boolean);
}

// Is this link the page that is open? location: from useLocation()
export function isCurrent(to, { pathname, search }) {
  const [path, query] = to.split("?");
  const view = (text) => new URLSearchParams(text).get("view");
  return pathname === path && view(search) === view(query);
}
