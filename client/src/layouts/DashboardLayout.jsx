// The logged-in user's own pages (listings, bookings, saved homes, account, admin) with a
// navigation card beside them, on phones and tablets a row of links that stays under the header. The
// open page is a dark block in both, so that this row is not taken for the tabs (Tabs.jsx) below it.
// The links come from constants/navigation.js. The page itself renders in <Outlet />.
import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import NavCount from "../components/NavCount.jsx";
import { accountGroups, isCurrent } from "../constants/navigation.js";
import { useAuth } from "../hooks/useAuth.jsx";
import { useCounts } from "../hooks/useCounts.js";

function SideNavigation() {
  const { user } = useAuth();
  const location = useLocation();
  const counts = useCounts();
  const rowRef = useRef(null);
  const view = new URLSearchParams(location.search).get("view");

  // Another part of a page (?view=) starts at the top like another page does
  useEffect(() => {
    window.scrollTo(0, 0);
    // Phones: the row is wider than the screen, so bring the open page's link into it
    const row = rowRef.current;
    const link = row.querySelector("[aria-current]");
    if (link) row.scrollLeft = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
  }, [view]);

  return (
    <nav
      aria-label="Your pages"
      className="max-lg:sticky max-lg:top-header max-lg:z-20 max-lg:px-2 max-lg:pb-2 sm:max-lg:px-3"
    >
      <span aria-hidden="true" className="veil lg:hidden" />
      <div
        ref={rowRef}
        className="scroll-row relative flex rounded-full p-1 max-lg:overflow-x-auto max-lg:bg-surface max-lg:shadow-soft max-lg:ring-1 max-lg:ring-ink/8 lg:sticky lg:bg-void lg:text-white lg:top-under-header lg:flex-col lg:gap-5 lg:rounded-hero lg:p-4 lg:pt-5"
      >
        {accountGroups(user.role).map((group) => (
          <div key={group.title}>
            <h2 className="mb-1.5 px-3 text-sm font-medium text-white/70 max-lg:hidden">
              {group.title}
            </h2>
            <ul className="flex lg:flex-col lg:gap-1">
              {group.links.map((link) => {
                const current = isCurrent(link.to, location);
                return (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      aria-current={current ? "page" : undefined}
                      className={`flex h-11 items-center gap-3 rounded-full px-3 font-medium whitespace-nowrap transition-colors max-lg:-outline-offset-2 max-lg:px-4 lg:rounded-md ${
                        current
                          ? "bg-sun text-void"
                          : "max-lg:hover:bg-ink/6 lg:text-white/90 lg:hover:bg-white/12"
                      }`}
                    >
                      <Icon name={link.icon} className="h-5 w-5 max-lg:hidden" />
                      <span className="lg:flex-1">{link.label}</span>
                      {link.count && <NavCount kind={link.count} counts={counts} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

export default function DashboardLayout() {
  return (
    <div className="own-pages mx-auto lg:grid lg:max-w-[88rem] lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:px-4 lg:pt-4 lg:pb-14">
      <SideNavigation />
      <div className="min-w-0 px-4 pt-6 pb-16 sm:px-6 lg:px-0 lg:pt-4 lg:pb-8 lg:pr-4">
        <Outlet />
      </div>
    </div>
  );
}
