// Top navigation shown on every page inside MainLayout.
// Knows who is logged in (useAuth) and shows the right links for buyers, sellers and admins.
// Laptops: every link in one row (AccountMenu for the user's own pages).
// Phones and tablets: the logo, the bell and a menu button (PhoneMenu).
// A bar of dark glass that floats over the page, with a little space around it.
// <Navbar />   <Navbar stays={false} />   scrolls away with the page
import { useCallback, useId, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ROLES } from "@realestate/shared";
import { MAIN_LINKS, accountGroups, isCurrent } from "../constants/navigation.js";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.jsx";
import { useCounts } from "../hooks/useCounts.js";
import { useDismiss } from "../hooks/useDismiss.js";
import Avatar from "./Avatar.jsx";
import Button from "./Button.jsx";
import Icon from "./Icon.jsx";
import InstallButton from "./InstallButton.jsx";
import Logo from "./Logo.jsx";
import NavCount from "./NavCount.jsx";
import NotificationBell from "./NotificationBell.jsx";
import ThemeSwitch from "./ThemeSwitch.jsx";

const TOP_LINK = "flex h-11 items-center gap-2 rounded-md px-3.5 font-medium transition-colors";
// The current page: on a soft green ground
const topLinkClass = ({ isActive }) =>
  `${TOP_LINK} ${isActive ? "bg-primary-soft text-primary" : "text-text hover:bg-subtle"}`;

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
        className="flex h-12 items-center gap-2 rounded-md pr-2.5 pl-1.5 font-medium transition-colors hover:bg-subtle aria-expanded:bg-subtle"
        aria-label={`Account menu, ${user.fullName}`}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
      >
        <Avatar name={user.fullName} size="sm" />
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
        className="flex h-11 w-11 items-center justify-center rounded-md transition-colors hover:bg-subtle"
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
              <InstallButton variant="secondary" className="col-span-2 *:w-full" />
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

export default function Navbar({ stays = true }) {
  const { user, ready, logout } = useAuth();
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
      {/* Only shows when reached with the Tab key. #content is in MainLayout. */}
      <a
        href="#content"
        className="pointer-events-auto sr-only rounded-md bg-primary font-semibold text-on-ink focus:not-sr-only focus:absolute focus:top-4 focus:left-6 focus:z-10 focus:px-4 focus:py-3"
      >
        Skip to main content
      </a>
      <nav
        aria-label="Main"
        className="nav-dark pointer-events-auto mx-auto flex h-14 max-w-[104rem] items-center rounded-card pr-1.5 pl-3 ring-1 lg:h-16 lg:pr-2.5 lg:pl-4"
      >
        <Link
          to={ROUTES.HOME}
          className="mr-6 flex h-11 items-center rounded-md xl:mr-10"
          aria-label="Aawas home"
        >
          <Logo tone="light" />
        </Link>

        <ul className="flex gap-1 max-lg:hidden">
          {/* The logo leads home */}
          {MAIN_LINKS.filter((link) => link.to !== ROUTES.HOME).map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} className={topLinkClass}>
                {link.label}
                {link.count && <NavCount kind={link.count} counts={counts} />}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1">
          <div className="max-lg:hidden">
            {user?.role === ROLES.ADMIN ? (
              <NavLink to={ROUTES.ADMIN} className={topLinkClass}>
                Dashboard
              </NavLink>
            ) : (
              <NavLink to={ROUTES.SCAN_REQUEST} className={topLinkClass}>
                List your property
              </NavLink>
            )}
          </div>
          <ThemeSwitch />
          {user ? (
            <>
              <NotificationBell />
              <AccountMenu user={user} counts={counts} onLogout={handleLogout} />
            </>
          ) : (
            // Not while a saved login is still being checked: "Log in" would flash up
            ready && (
              <>
                <Link to={ROUTES.LOGIN} className={`${TOP_LINK} hover:bg-subtle max-lg:hidden`}>
                  Log in
                </Link>
                <Link
                  to={ROUTES.SIGNUP}
                  className="ml-1 inline-flex h-11 items-center rounded-md bg-sun px-5 font-semibold text-void transition hover:bg-white max-lg:hidden"
                >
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
