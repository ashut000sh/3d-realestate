// Top navigation shown on every page inside MainLayout.
// Knows who is logged in (useAuth) and shows the right links for buyers, sellers and admins.
// Laptops: every link in one row (AccountMenu for the user's own pages).
// Phones and tablets: the logo, the bell and a menu button (PhoneMenu).
// No bar: small round pieces of frosted glass float over the page (ios-glass and pill in
// styles/index.css), the logo, the pages in one line (a thin icon beside each word), and the user's
// own buttons.
// <Navbar />   <Navbar stays={false} />   scrolls away with the page
import { useCallback, useEffect, useId, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ROLES } from "@realestate/shared";
import { MAIN_LINKS, accountGroups, isCurrent } from "../constants/navigation.js";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.jsx";
import { useCounts } from "../hooks/useCounts.js";
import { useDismiss } from "../hooks/useDismiss.js";
import { useMainPages } from "../hooks/useMainPages.js";
import Avatar from "./Avatar.jsx";
import Button from "./Button.jsx";
import Icon from "./Icon.jsx";
import InstallButton from "./InstallButton.jsx";
import Logo from "./Logo.jsx";
import NavCount from "./NavCount.jsx";
import NotificationBell from "./NotificationBell.jsx";
import ThemeSwitch from "./ThemeSwitch.jsx";

// A page in the line: a thin icon and its name beside it. A fine line under the word marks the current
// page; it also draws itself under the word the mouse is on
function TopLink({ to, icon, label, count, counts }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `group/top flex h-pill items-center gap-1.5 rounded-full px-3 ${
          isActive ? "[&_.top-line]:scale-x-100" : ""
        }`
      }
    >
      <Icon name={icon} className="h-4.5 w-4.5" />
      <span className="relative py-1">
        {label}
        <span
          aria-hidden="true"
          className="top-line absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-current transition-transform duration-300 ease-soft group-hover/top:scale-x-100"
        />
      </span>
      {count && <NavCount kind={count} counts={counts} />}
    </NavLink>
  );
}

// One row in the account menu and the phone menu
function MenuLink({ link, counts, onClick }) {
  const current = isCurrent(link.to, useLocation());
  return (
    <Link
      to={link.to}
      onClick={onClick}
      aria-current={current ? "page" : undefined}
      className={`flex h-11 items-center gap-3 rounded-md px-3 font-medium transition-colors ${
        current ? "bg-primary-soft text-primary" : "text-text hover:bg-subtle"
      }`}
    >
      <Icon name={link.icon} className="h-5 w-5 text-muted" />
      <span className="flex-1">{link.label}</span>
      {link.count && <NavCount kind={link.count} counts={counts} />}
    </Link>
  );
}

// The user's own pages, group by group, with a line between the groups
function AccountLinks({ role, counts, onClick }) {
  return accountGroups(role).map((group) => (
    <ul
      key={group.title}
      aria-label={group.title}
      className="border-border py-2 not-first:border-t first:pt-0"
    >
      {group.links.map((link) => (
        <li key={link.to}>
          <MenuLink link={link} counts={counts} onClick={onClick} />
        </li>
      ))}
    </ul>
  ));
}

function AccountMenu({ user, counts, onLogout }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const panelId = useId();

  return (
    <div ref={ref} className="relative max-lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="ios-glass pill gap-2 pr-3 pl-1"
        aria-label={`Account menu, ${user.fullName}`}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
      >
        <Avatar name={user.fullName} size="xs" />
        <span className="max-w-28 truncate">{user.fullName.split(" ")[0]}</span>
        <Icon name="chevronDown" className="h-4 w-4 text-muted" />
      </button>
      {open && (
        <div
          id={panelId}
          className="absolute right-0 mt-4 w-76 origin-top-right animate-drop rounded-card bg-surface p-2 shadow-lift ring-1 ring-ink/5"
        >
          <div className="mb-2 flex items-center gap-3 rounded-md bg-background p-3">
            <Avatar name={user.fullName} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.fullName}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
              <p className="text-sm text-muted first-letter:uppercase">{user.role} account</p>
            </div>
          </div>
          <AccountLinks role={user.role} counts={counts} onClick={close} />
          <div className="border-t border-border pt-2">
            <button
              type="button"
              onClick={onLogout}
              className="flex h-11 w-full items-center gap-3 rounded-md px-3 font-medium transition-colors hover:bg-subtle"
            >
              <Icon name="logout" className="h-5 w-5 text-muted" /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PhoneMenu({ user, counts, onLogout }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const panelId = useId();

  return (
    <div ref={ref} className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-ink/6"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
      >
        <Icon name={open ? "x" : "menu"} className="h-6 w-6" />
      </button>
      {open && (
        // Nothing of the page shows around the menu
        <div aria-hidden="true" className="fixed inset-0 -z-10 bg-background" />
      )}
      {open && (
        <div
          id={panelId}
          // The buttons stand at the bottom, where the thumb is
          className="fixed inset-x-2 top-header bottom-2 flex animate-drop flex-col overflow-y-auto overscroll-contain rounded-card bg-surface p-3 pb-edge-3 shadow-lift ring-1 ring-ink/5"
        >
          <ul className="grid gap-1">
            {MAIN_LINKS.map((link) => (
              <li key={link.to}>
                <MenuLink link={link} counts={counts} onClick={close} />
              </li>
            ))}
          </ul>
          {user && (
            <div className="mt-4 border-t border-border pt-4">
              <div className="mb-2 flex items-center gap-3 rounded-md bg-background p-3">
                <Avatar name={user.fullName} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{user.fullName}</p>
                  <p className="text-sm text-muted first-letter:uppercase">{user.role} account</p>
                </div>
              </div>
              <AccountLinks role={user.role} counts={counts} onClick={close} />
            </div>
          )}
          <div className="mt-auto pt-4">
            <div className="grid grid-cols-2 gap-2 border-t border-border pt-4">
              <InstallButton wide className="col-span-2" />
              {/* Sellers and admins have their own link to this in the list above */}
              {(!user || user.role === ROLES.BUYER) && (
                <Button to={ROUTES.SCAN_REQUEST} variant="secondary" className="col-span-2">
                  List your property
                </Button>
              )}
              {user ? (
                <Button variant="secondary" onClick={onLogout} className="col-span-2">
                  Log out
                </Button>
              ) : (
                <>
                  <Button to={ROUTES.LOGIN} variant="secondary">
                    Log in
                  </Button>
                  <Button to={ROUTES.SIGNUP} variant="sun">
                    Sign up
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Is the page still at its very top? There the header lies on the first picture
function useAtTop() {
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const look = () => setAtTop(window.scrollY < 24);
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);
  return atTop;
}

export default function Navbar({ stays = true }) {
  const atTop = useAtTop();
  const pages = useMainPages();
  const { user, ready, waiting, logout } = useAuth();
  const navigate = useNavigate();
  const counts = useCounts();

  function handleLogout() {
    logout();
    navigate(ROUTES.HOME);
  }

  return (
    <header
      // The space around the bar lets clicks through to the page
      className={`pointer-events-none top-0 z-[1000] h-header px-2 pt-2 sm:px-3 lg:px-4 lg:pt-3 ${stays ? "sticky" : "relative"}`}
    >
      {stays && (
        <span
          aria-hidden="true"
          data-top={atTop}
          className="edge-fade transition-opacity duration-300"
        />
      )}
      {/* Only shows when reached with the Tab key. #content is in MainLayout. */}
      <a
        href="#content"
        className="pointer-events-auto sr-only rounded-md bg-primary font-semibold text-on-ink focus:not-sr-only focus:absolute focus:top-4 focus:left-6 focus:z-10 focus:px-4 focus:py-3"
      >
        Skip to main content
      </a>
      <nav
        aria-label="Main"
        // Computers: the pages stand exactly in the middle, however wide the two sides are
        className="mx-auto flex max-w-[104rem] items-center justify-between gap-3 *:pointer-events-auto lg:grid lg:grid-cols-[1fr_auto_1fr]"
      >
        <Link
          to={ROUTES.HOME}
          className="ios-glass pill pr-3.5 pl-1.5 lg:justify-self-start"
          aria-label="Aawas home"
        >
          <Logo />
        </Link>

        <ul className="ios-glass pill px-1 max-lg:hidden">
          {pages.map((link) => (
            <li key={link.to}>
              <TopLink {...link} counts={counts} />
            </li>
          ))}
        </ul>

        {/* Computers: small buttons side by side. Phones: one piece of glass with the icons on it */}
        <div className="flex items-center max-lg:ios-glass max-lg:px-0.5 lg:gap-2.5 lg:justify-self-end">
          <ThemeSwitch />
          {user ? (
            <>
              <NotificationBell />
              <AccountMenu user={user} counts={counts} onLogout={handleLogout} />
            </>
          ) : (
            // Not while a saved login is still being checked: "Log in" would flash up
            ready &&
            !waiting && (
              <>
                <Link to={ROUTES.LOGIN} className="ios-glass pill px-3.5 max-lg:hidden">
                  Log in
                </Link>
                <Link
                  to={ROUTES.SIGNUP}
                  className="pill gap-1.5 bg-sun pr-3.5 pl-2.5 text-void transition-colors hover:bg-ink hover:text-on-ink max-lg:hidden"
                >
                  <Icon name="spark" className="h-4.5 w-4.5 fill-current stroke-none" />
                  Sign up
                </Link>
              </>
            )
          )}
          <PhoneMenu user={user} counts={counts} onLogout={handleLogout} />
        </div>
      </nav>
    </header>
  );
}
