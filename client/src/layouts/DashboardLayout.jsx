// The logged-in user's own pages (listings, bookings, saved homes, account, admin) with a
// navigation beside them, on phones and tablets a row of links above them. The open page is a soft
// green block in both, so that this row is not taken for the tabs (Tabs.jsx) of the page below it.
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
      className="border-border bg-surface max-lg:border-b lg:bg-transparent"
    >
      <div
        ref={rowRef}
        className="scroll-row relative flex px-1 max-lg:overflow-x-auto max-lg:py-1.5 sm:px-3 lg:sticky lg:top-under-header lg:flex-col lg:gap-6 lg:p-0"
      >
        {accountGroups(user.role).map((group) => (
          <div key={group.title}>
            <h2 className="mb-2 px-3 text-sm font-semibold text-muted max-lg:hidden">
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
                      className={`flex h-11 items-center gap-3 rounded-md px-3 font-medium whitespace-nowrap transition-colors max-lg:-outline-offset-2 ${
                        current
                          ? "bg-primary-soft text-primary"
                          : "text-text hover:bg-subtle hover:text-primary"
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
    <div className="mx-auto lg:grid lg:max-w-page lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14 lg:px-8 lg:py-14">
      <SideNavigation />
      <div className="min-w-0 px-4 pt-8 pb-16 sm:px-6 lg:px-0 lg:pt-0 lg:pb-8">
        <Outlet />
      </div>
    </div>
  );
}
