// Site footer, shown on every page inside MainLayout. Real links only.
import { Link } from "react-router-dom";
import { DISTRICTS, LISTING_TYPE } from "@realestate/shared";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.jsx";
import Logo from "./Logo.jsx";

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

function Column({ title, links }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-sm font-medium text-white/70">{title}</h2>
      <ul className="mt-3">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:underline lg:min-h-10"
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
    <footer className="mt-8 bg-ink pb-safe-b text-white lg:mt-12">
      <div className="wrap grid grid-cols-[minmax(11rem,1fr)_minmax(0,1fr)] gap-x-4 gap-y-12 pt-16 pb-12 lg:grid-cols-[minmax(0,1fr)_repeat(3,max-content)] lg:gap-x-16 lg:pt-24 xl:gap-x-24 lg:pb-16">
        <div className="max-lg:col-span-2">
          <Link to={ROUTES.HOME} aria-label="Aawas home" className="inline-flex rounded-md">
            <Logo tone="light" size={40} />
          </Link>
          <p className="mt-6 max-w-sm text-lg text-white/80">
            Homes for sale, for rent and for short stays in Nepal. Walk through them in 3D before
            you visit.
          </p>
        </div>
        <Column title="Find a home" links={FIND} />
        <Column title="Districts" links={BY_DISTRICT} />
        <Column title={user ? "Your account" : "Owners and account"} links={accountColumn(user)} />
      </div>
      <div className="wrap">
        <p className="border-t border-white/20 py-6 text-sm text-white/70">
          © {new Date().getFullYear()} Aawas. Final Year Project, Presidential Graduate School.
        </p>
      </div>
    </footer>
  );
}
