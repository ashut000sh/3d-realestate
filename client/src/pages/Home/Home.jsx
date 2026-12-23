// Screen:    Home
// URL:       ROUTES.HOME  ("/home")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 4 Home
// Job:       Property search, large homes with a tour, what a 3D tour is, the newest homes,
//            districts, listing a home.
//
// The photo is the first screen: the title stands in its sky, the search at its foot. Every home and
// every number shown comes from the API.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DISTRICTS, LISTING_TYPE, searchFiltersToQuery } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import EmptyState, { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import ListingCard, { ListingCardSkeleton } from "../../components/ListingCard.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { searchListings } from "../../services/listings.service.js";
import { LISTING_TYPE_LABEL } from "../../utils/formatPrice.js";
import HomeHero from "./HomeHero.jsx";
import TourViews from "./TourViews.jsx";
import { SHOWN_HOME } from "./shownHome.js";

const ALL = "all";
const TABS = [
  { value: ALL, label: "All" },
  ...Object.values(LISTING_TYPE).map((value) => ({ value, label: LISTING_TYPE_LABEL[value] })),
];

const DISTRICT_AREAS = {
  Kathmandu: "From Thamel to Budhanilkantha",
  Lalitpur: "Patan and the towns to the south",
  Bhaktapur: "The old city, Thimi and Suryabinayak",
  Kaski: "Pokhara and Phewa Lake",
  Chitwan: "Bharatpur and Sauraha",
};

const OWNER_STEPS = [
  {
    title: "Send the details",
    text: "Add the price, size and photos, and choose a date for the scan.",
  },
  {
    title: "We visit and scan",
    text: "Our team scans the rooms and prepares the 3D tour.",
  },
  {
    title: "Your listing goes live",
    text: "Buyers and tenants open the tour, then ask for a viewing.",
  },
];

// The newest homes of one type. Kept per type, so going back to a tab is instant.
function useLatest(tab) {
  const [pages, setPages] = useState({}); // { [tab]: { items, total } or { error } }
  const page = pages[tab];
  useEffect(() => {
    if (page) return undefined;
    let cancelled = false;
    const keep = (value) => !cancelled && setPages((prev) => ({ ...prev, [tab]: value }));
    searchListings({ type: tab === ALL ? "" : tab, page: 1 })
      .then(({ items, total }) => keep({ items, total }))
      .catch((err) => keep({ error: err.message }));
    return () => {
      cancelled = true;
    };
  }, [tab, page]);
  const retry = () => setPages((prev) => ({ ...prev, [tab]: undefined }));
  return { page, all: pages[ALL], retry };
}

// Live homes in each district (null until counted)
function useDistrictCounts() {
  const [counts, setCounts] = useState(null);
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      DISTRICTS.map((district) =>
        searchListings({ district, page: 1 })
          .then((data) => data.total)
          .catch(() => null),
      ),
    ).then((totals) => {
      if (!cancelled) setCounts(Object.fromEntries(DISTRICTS.map((d, i) => [d, totals[i]])));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return counts;
}

const homes = (count) => `${count} ${count === 1 ? "home" : "homes"}`;

// The two largest homes with a tour, not counting the one in the photo at the top
const pickLarge = (items) =>
  items
    .filter((home) => home.hasTour && home.title !== SHOWN_HOME)
    .sort((a, b) => b.areaSqft - a.areaSqft)
    .slice(0, 2);

export default function Home() {
  const [tab, setTab] = useState(ALL);
  const { page, all, retry } = useLatest(tab);
  usePageTitle(null);
  const shown = all?.items?.find((item) => item.title === SHOWN_HOME);
  const large = all?.items ? pickLarge(all.items) : null; // null = still loading

  return (
    <main className="pb-16">
      <HomeHero home={shown} />

      {!all?.error && large?.length !== 0 && (
        <section className="wrap mt-section" aria-labelledby="large-title">
          <h2 id="large-title" className="section-title">
            Large homes with a 3D tour
          </h2>
          <div className="mt-8 grid gap-x-8 gap-y-12 md:grid-cols-2" aria-busy={!large}>
            {large
              ? large.map((listing) => <ListingCard key={listing.id} listing={listing} large />)
              : [0, 1].map((i) => <ListingCardSkeleton key={i} large />)}
          </div>
        </section>
      )}

      <TourViews home={shown} />

      <section className="wrap mt-section" aria-labelledby="latest-title">
        <div className="flex flex-wrap items-center justify-between gap-x-8">
          <h2 id="latest-title" className="section-title">
            Latest homes
          </h2>
          <Link
            to={`${ROUTES.SEARCH}?${searchFiltersToQuery({ type: tab === ALL ? "" : tab })}`}
            className="link -mr-1.5 inline-flex h-11 items-center gap-1 rounded-md"
          >
            {page?.total ? `See all ${homes(page.total)}` : "See all homes"}
            <Icon name="chevronRight" className="h-5 w-5" />
          </Link>
        </div>
        <Tabs
          id="latest"
          label="Type of home"
          value={tab}
          onChange={setTab}
          items={TABS}
          className="mt-2"
        />
        <div {...tabPanel("latest", tab)} className="mt-8">
          {/* Under "All", the two large homes above are not shown a second time */}
          <LatestHomes page={page} skip={tab === ALL ? large : null} onRetry={retry} />
        </div>
      </section>

      <Districts />

      <section
        className="wrap mt-section grid gap-x-8 gap-y-10 lg:grid-cols-12"
        aria-labelledby="owners-title"
      >
        <div className="lg:col-span-4">
          <h2 id="owners-title" className="section-title">
            List your property
          </h2>
          <p className="mt-3 max-w-sm text-muted">
            Listing is free for owners. Our team makes the 3D tour.
          </p>
          <Button to={ROUTES.SCAN_REQUEST} variant="secondary" className="mt-8">
            List your property
          </Button>
        </div>
        <ol className="grid gap-8 md:grid-cols-3 lg:col-span-8">
          {OWNER_STEPS.map((step, i) => (
            <li key={step.title} className="border-t border-border pt-5">
              <p className="text-sm text-muted tabular-nums">Step {i + 1}</p>
              <h3 className="mt-3 text-lg font-medium tracking-tight">{step.title}</h3>
              <p className="mt-2 text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

function LatestHomes({ page, skip, onRetry }) {
  if (page?.error) {
    return <ErrorState title="The homes could not be loaded" text={page.error} onRetry={onRetry} />;
  }
  if (page?.items.length === 0) {
    return (
      <EmptyState
        icon="home"
        title="No homes of this type at the moment"
        text="Please choose another type or check again later."
      />
    );
  }
  // Up to two rows on a computer (4 or 3 in a row), four homes on a phone
  const grid =
    "grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 xl:grid-cols-4 max-sm:[&>*:nth-child(n+5)]:hidden lg:max-xl:[&>*:nth-child(n+7)]:hidden";
  return (
    <div className={grid} aria-busy={!page}>
      {page
        ? page.items
            .filter((listing) => !skip?.includes(listing))
            .slice(0, 8)
            .map((listing) => <ListingCard key={listing.id} listing={listing} />)
        : Array.from({ length: 8 }, (_, i) => <ListingCardSkeleton key={i} />)}
    </div>
  );
}

// One row for each district, with the number of live homes there
function Districts() {
  const counts = useDistrictCounts();
  return (
    <section
      className="wrap mt-section grid gap-x-8 gap-y-6 lg:grid-cols-12"
      aria-labelledby="districts-title"
    >
      <h2 id="districts-title" className="section-title lg:col-span-4">
        Homes by district
      </h2>
      <ul className="divide-y divide-border border-y border-border lg:col-span-8">
        {DISTRICTS.map((district) => (
          <li key={district}>
            <Link
              to={`${ROUTES.SEARCH}?district=${district}`}
              className="group/row grid min-h-20 grid-cols-[1fr_auto_auto] items-center gap-x-4 rounded-md py-4 transition-colors hover:text-primary sm:grid-cols-[1fr_1.6fr_4rem_auto] sm:gap-x-8"
            >
              <span className="text-xl font-medium tracking-tight">{district}</span>
              <span className="text-muted max-sm:order-last max-sm:col-span-3">
                {DISTRICT_AREAS[district]}
              </span>
              <span className="text-right whitespace-nowrap text-muted tabular-nums">
                {/* Not known (still loading, or the count failed): the link works without it */}
                {typeof counts?.[district] === "number" && homes(counts[district])}
              </span>
              <Icon
                name="chevronRight"
                className="h-5 w-5 text-muted transition-transform group-hover/row:translate-x-1 group-hover/row:text-primary"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
