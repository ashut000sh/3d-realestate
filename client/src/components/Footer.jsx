// Site footer, shown on every page inside MainLayout. Real links only.
import { Link } from "react-router-dom";
import { DISTRICTS, LISTING_TYPE } from "@realestate/shared";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.jsx";
import InstallButton from "./InstallButton.jsx";
import Logo from "./Logo.jsx";
import SampleNote, { SAMPLE_SITE } from "./SampleNote.jsx";

const FIND = [
  { to: `${ROUTES.SEARCH}?type=${LISTING_TYPE.SALE}`, label: "Homes for sale" },
  { to: `${ROUTES.SEARCH}?type=${LISTING_TYPE.RENT}`, label: "Homes for rent" },
  { to: `${ROUTES.SEARCH}?type=${LISTING_TYPE.SHORT_STAY}`, label: "Short stays" },
  { to: ROUTES.COMPARE, label: "Compare homes" },
  { to: ROUTES.MORTGAGE, label: "Home loan calculator" },
];

const BY_DISTRICT = DISTRICTS.map((district) => ({
  to: `${ROUTES.SEARCH}?district=${district}`,
  label: district,
}));

const ABOUT = [
  { to: ROUTES.ABOUT, label: "About" },
  { to: ROUTES.HELP, label: "Help" },
  { to: ROUTES.CONTACT, label: "Contact" },
  { to: ROUTES.PRIVACY, label: "Privacy" },
];

const accountColumn = (user) => [
  { to: ROUTES.SCAN_REQUEST, label: "List your property" },
  ...(user
    ? [
        { to: ROUTES.MY_BOOKINGS, label: "My bookings" },
        { to: ROUTES.SAVED, label: "Saved homes" },
        { to: ROUTES.ACCOUNT, label: "Account settings" },
      ]
    : [
        { to: ROUTES.LOGIN, label: "Log in" },
        { to: ROUTES.SIGNUP, label: "Create an account" },
      ]),
];

// wide: on phones it takes the whole line, its links stand in two columns
function Column({ title, links, wide = false, className = "" }) {
  return (
    <nav aria-label={title} className={`${wide ? "max-sm:col-span-full" : ""} ${className}`}>
      <h2 className="text-sm font-medium text-white/70">{title}</h2>
      <ul
        className={`mt-1.5 ${wide ? "max-sm:grid max-sm:grid-cols-[minmax(10.5rem,1fr)_minmax(0,1fr)] max-sm:gap-x-4" : ""}`}
      >
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="inline-flex min-h-11 min-w-11 items-center rounded-sm underline-offset-4 transition-colors hover:text-brass lg:pointer-fine:min-h-9"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  const { user } = useAuth();
  return (
    <footer className="relative isolate mx-2 mt-12 mb-2 overflow-hidden rounded-[2.5rem] bg-void pb-safe-b text-white sm:mx-3 sm:mb-3 lg:mt-16">
      <div className="wide grid grid-cols-[minmax(10.5rem,1fr)_minmax(0,1fr)] gap-x-4 gap-y-8 pt-10 pb-9 sm:grid-cols-4 lg:grid-cols-[minmax(0,1fr)_repeat(4,max-content)] lg:gap-x-12 lg:pt-12 lg:pb-10 xl:gap-x-20">
        <div className="max-lg:col-span-full">
          <Link
            to={ROUTES.HOME}
            aria-label="Aawas home"
            className="inline-flex h-11 items-center rounded-md"
          >
            <Logo tone="light" size={36} />
          </Link>
          <p className="mt-3 max-w-xs text-white/75 text-pretty">
            Homes for sale, for rent and for short stays in Nepal. Walk through them in 3D before
            you visit.
          </p>
          <InstallButton className="mt-5" />
        </div>
        <Column title="Find a home" links={FIND} />
        {/* On phones the home page and the search have the districts */}
        <Column title="Districts" links={BY_DISTRICT} className="max-sm:hidden" />
        <Column
          wide
          title={user ? "Your account" : "Owners and account"}
          links={accountColumn(user)}
          className="max-sm:order-last"
        />
        <Column title="Aawas" links={ABOUT} />
      </div>
      {SAMPLE_SITE && (
        <div className="wide">
          <SampleNote className="border-t border-white/15 py-5 text-white/70" />
        </div>
      )}
    </footer>
  );
}
