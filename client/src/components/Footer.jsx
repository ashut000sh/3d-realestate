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
      <h2 className="font-semibold text-white">{title}</h2>
      <ul className="mt-2">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="inline-flex min-h-11 items-center rounded-sm text-white/80 underline-offset-4 hover:text-white hover:underline md:min-h-9"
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
    <footer className="mt-12 bg-ink pb-safe-b text-sm text-white/80 sm:mt-16">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-8 py-10 sm:py-12 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="max-md:col-span-2">
          <Logo tone="light" />
          <p className="mt-4 max-w-xs">
            Homes for sale, for rent and for short stays in Nepal, with 3D tours.
          </p>
        </div>
        <Column title="Find a home" links={FIND} />
        <Column title="Districts" links={BY_DISTRICT} />
        <Column title={user ? "Your account" : "Owners and account"} links={accountColumn(user)} />
      </div>
      <div className="border-t border-white/20">
        <p className="wrap py-6">
          © {new Date().getFullYear()} Aawas. Final Year Project, Presidential Graduate School.
        </p>
      </div>
    </footer>
  );
}
