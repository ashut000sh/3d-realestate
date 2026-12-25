// Site footer, shown on every page inside MainLayout. Real links only.
import { Link } from "react-router-dom";
import { DISTRICTS, LISTING_TYPE } from "@realestate/shared";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.jsx";
import InstallButton from "./InstallButton.jsx";
import Logo from "./Logo.jsx";
import SampleNote from "./SampleNote.jsx";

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

// wide: on phones and tablets it takes the whole line, its links stand in two columns
function Column({ title, links, wide = false }) {
  return (
    <nav aria-label={title} className={wide ? "max-lg:col-span-full" : ""}>
      <h2 className="text-sm font-medium text-white/70">{title}</h2>
      <ul
        className={`mt-3 ${wide ? "max-lg:grid max-lg:grid-cols-[minmax(11rem,1fr)_minmax(0,1fr)] max-lg:gap-x-4" : ""}`}
      >
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="inline-flex min-h-11 min-w-11 items-center rounded-sm underline-offset-4 transition-colors hover:text-brass lg:pointer-fine:min-h-10"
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
    <footer className="relative isolate mx-2 mt-16 mb-2 overflow-hidden rounded-[2.5rem] bg-void pb-safe-b text-white sm:mx-3 sm:mb-3 lg:mt-24">
      <div className="wide grid grid-cols-[minmax(11rem,1fr)_minmax(0,1fr)] gap-x-4 gap-y-12 pt-16 pb-12 lg:grid-cols-[minmax(0,1fr)_repeat(3,max-content)] lg:gap-x-16 lg:pt-24 xl:gap-x-24 lg:pb-16">
        <div className="max-lg:col-span-2">
          <Link
            to={ROUTES.HOME}
            aria-label="Aawas home"
            className="inline-flex h-11 items-center rounded-md"
          >
            <Logo tone="light" size={40} />
          </Link>
          <p className="mt-6 max-w-md text-3xl leading-[1.15] font-semibold tracking-tight text-balance">
            Homes for sale, for rent and for short stays in Nepal. Walk through them in 3D before
            you visit.
          </p>
          <InstallButton variant="light" className="mt-8" />
        </div>
        <Column title="Find a home" links={FIND} />
        <Column title="Districts" links={BY_DISTRICT} />
        <Column
          wide
          title={user ? "Your account" : "Owners and account"}
          links={accountColumn(user)}
        />
      </div>
      <div className="wide">
        <div className="space-y-2 border-t border-white/15 py-6 text-sm text-white/70">
          <SampleNote />
          <p>
            © {new Date().getFullYear()} Aawas. Final Year Project, Presidential Graduate School.
          </p>
        </div>
      </div>
      {/* The name once more, as wide as the page: "Aawas", drawn in styles/index.css */}
      <div aria-hidden="true" className="footer-word" />
    </footer>
  );
}
