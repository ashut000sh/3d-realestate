// Top navigation shown on every page inside MainLayout.
// Knows who is logged in (useAuth) and shows the right links for buyers, sellers and admins.
// Laptops: every link in one row (AccountMenu for the user's own pages).
// Phones and tablets: the logo, the bell and a menu button (PhoneMenu).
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
import Logo from "./Logo.jsx";
import NavCount from "./NavCount.jsx";
import NotificationBell from "./NotificationBell.jsx";

// The current page: green, with a bar on the header's bottom edge
const topLinkClass = ({ isActive }) =>
  `relative flex h-full items-center gap-2 px-3 font-medium transition-colors after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 ${
    isActive ? "text-primary after:bg-primary" : "text-text hover:text-primary"
  }`;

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
    <ul key={group.title} aria-label={group.title} className="border-t border-border py-2">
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
        className="flex h-11 items-center gap-2 rounded-md px-2 font-medium transition-colors hover:bg-subtle"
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
          className="absolute right-0 mt-4.5 w-72 animate-fade-in rounded-card border border-border bg-surface p-2 shadow-lift"
        >
          <div className="px-3 pt-2 pb-4">
            <p className="truncate font-semibold">{user.fullName}</p>
            <p className="truncate text-sm text-muted">{user.email}</p>
            <p className="mt-1 text-sm text-muted first-letter:uppercase">{user.role} account</p>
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
        className="-mr-2 flex h-11 w-11 items-center justify-center rounded-md transition-colors hover:bg-subtle"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
      >
        <Icon name={open ? "x" : "menu"} className="h-6 w-6" />
      </button>
      {open && (
        <div
          id={panelId}
          className="fixed inset-x-0 top-header bottom-0 animate-fade-in overflow-y-auto overscroll-contain bg-surface pt-4 pr-edge-4 pb-edge-4 pl-edge-4"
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
              <div className="flex items-center gap-3 px-3 pb-2">
                <Avatar name={user.fullName} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{user.fullName}</p>
                  <p className="text-sm text-muted first-letter:uppercase">{user.role} account</p>
                </div>
              </div>
              <AccountLinks role={user.role} counts={counts} onClick={close} />
            </div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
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
                <Button to={ROUTES.SIGNUP}>Sign up</Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, ready, logout } = useAuth();
  const navigate = useNavigate();
  const counts = useCounts();

  function handleLogout() {
    logout();
    navigate(ROUTES.HOME);
  }

  return (
    <header className="sticky top-0 z-[1000] h-header border-b border-border bg-surface">
      {/* Only shows when reached with the Tab key. #content is in MainLayout. */}
      <a
        href="#content"
        className="sr-only rounded-md bg-primary font-semibold text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-10 focus:px-4 focus:py-3"
      >
        Skip to main content
      </a>
      <nav
        aria-label="Main"
        className="mx-auto flex h-full max-w-page items-center px-4 sm:px-6 lg:px-8"
      >
        <Link
          to={ROUTES.HOME}
          className="mr-6 flex h-11 items-center rounded-md"
          aria-label="Aawas home"
        >
          <Logo />
        </Link>

        <ul className="flex h-full max-lg:hidden">
          {MAIN_LINKS.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} className={topLinkClass} end={link.to === ROUTES.HOME}>
                {link.label}
                {link.count && <NavCount kind={link.count} counts={counts} />}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-2">
          {user?.role === ROLES.ADMIN ? (
            <Button to={ROUTES.ADMIN} variant="secondary" className="max-lg:hidden">
              Dashboard
            </Button>
          ) : (
            <Button to={ROUTES.SCAN_REQUEST} variant="secondary" className="max-lg:hidden">
              List your property
            </Button>
          )}
          {user ? (
            <>
              <NotificationBell />
              <AccountMenu user={user} counts={counts} onLogout={handleLogout} />
            </>
          ) : (
            // Not while a saved login is still being checked: "Log in" would flash up
            ready && (
              <>
                <Button to={ROUTES.LOGIN} variant="ghost" className="max-lg:hidden">
                  Log in
                </Button>
                <Button to={ROUTES.SIGNUP} className="max-lg:hidden">
                  Sign up
                </Button>
              </>
            )
          )}
          <PhoneMenu user={user} counts={counts} onLogout={handleLogout} />
        </div>
      </nav>
    </header>
  );
}
