// Screen:    AdminDashboard
// URL:       ROUTES.ADMIN  ("/admin"), one part at a time: ?view=scans | listings | reports |
//            messages | bookings | people.
//            The tab inside a part is in the address too (?tab=), so a link can open it.
// Owner:     M1  (see docs/TEAM.md)
// Wireframe: 12 Admin Dashboard
// Job:       What is waiting and how the site is doing, scan requests and finished 3D tours,
//            listings and who confirmed them, reports, bookings, people. Admin only (App.jsx wraps it in RequireAuth).
//            The links between the parts are in constants/navigation.js.
import { useNavigate, useSearchParams } from "react-router-dom";
import { ROUTES, withView } from "../../constants/routes.js";
import AllBookings from "./AllBookings.jsx";
import ContactMessages from "./ContactMessages.jsx";
import Listings from "./Listings.jsx";
import Overview from "./Overview.jsx";
import People from "./People.jsx";
import Reports from "./Reports.jsx";
import ScanQueue from "./ScanQueue.jsx";

export default function AdminDashboard() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const view = params.get("view");
  const part = {
    tab: params.get("tab"),
    onTab: (tab) => navigate(withView(ROUTES.ADMIN, view, tab), { replace: true }),
  };

  return (
    <main>
      {view === "scans" ? (
        <ScanQueue {...part} />
      ) : view === "listings" ? (
        <Listings {...part} />
      ) : view === "reports" ? (
        <Reports {...part} />
      ) : view === "messages" ? (
        <ContactMessages {...part} />
      ) : view === "bookings" ? (
        <AllBookings {...part} />
      ) : view === "people" ? (
        <People {...part} />
      ) : (
        <Overview />
      )}
    </main>
  );
}
