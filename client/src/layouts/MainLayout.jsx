// Wraps every page that should show the navbar. The page renders in <Outlet />.
import { useLayoutEffect } from "react";
import { Outlet, useLocation, useMatch } from "react-router-dom";
import Footer from "../components/Footer.jsx";
import Navbar from "../components/Navbar.jsx";
import { ROUTES } from "../constants/routes.js";

export default function MainLayout() {
  const { pathname } = useLocation();
  const onListing = useMatch(ROUTES.LISTING);
  // Pages in which large pictures lead lie on white, all others on a cool grey with white cards
  const white = onListing || [ROUTES.HOME, ROUTES.SEARCH, ROUTES.COMPARE].includes(pathname);

  // New page -> start at the top (the browser keeps the old scroll position otherwise). Before the
  // page is drawn, so that it never shows further down first.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={`flex min-h-screen flex-col ${white ? "bg-surface" : ""}`}>
      {/* A listing has its own bar that stays, with "Book a viewing" */}
      <Navbar stays={!onListing} />
      {/* The navbar's "Skip to main content" link jumps here. At least as high as the window, so
          the footer doesn't jump away when a page has loaded. */}
      <div
        id="content"
        tabIndex={-1}
        className="min-h-[calc(100dvh-var(--spacing-header))] flex-1 outline-none"
      >
        <Outlet />
      </div>
      {/* The messages fill the window */}
      {pathname !== ROUTES.CHAT && <Footer />}
    </div>
  );
}
