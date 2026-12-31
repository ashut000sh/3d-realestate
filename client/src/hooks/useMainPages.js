// The main pages as links for the header: Explore, Compare, Messages and "List a home" (admins: Dashboard).
// const pages = useMainPages();   [{ to, icon, label, count }, ...]
import { ROLES } from "@realestate/shared";
import { MAIN_LINKS } from "../constants/navigation.js";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "./useAuth.jsx";

export function useMainPages() {
  const { user } = useAuth();
  return [
    ...MAIN_LINKS.filter((link) => link.to !== ROUTES.HOME), // the logo leads home
    user?.role === ROLES.ADMIN
      ? { to: ROUTES.ADMIN, icon: "chart", label: "Dashboard" }
      : { to: ROUTES.SCAN_REQUEST, icon: "plus", label: "List a home" },
  ];
}
