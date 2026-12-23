// Screen:    Home
// URL:       ROUTES.HOME  ("/home")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 4 Home
// Job:       Property search, the newest homes, what a 3D tour is for, districts, listing a home.
//
// Real content first: the search and the newest homes stand on the first screen. Every number
// shown is counted by the API.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DISTRICTS, LISTING_TYPE, searchFiltersToQuery } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import EmptyState, { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import ListingCard, { ListingCardSkeleton } from "../../components/ListingCard.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import TourPicture, { TOUR_PICTURE_TITLE } from "../../components/TourPicture.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { searchListings } from "../../services/listings.service.js";
import { LISTING_TYPE_LABEL } from "../../utils/formatPrice.js";
import HomeSearch from "./HomeSearch.jsx";

const ALL = "all";
const TABS = [
  { value: ALL, label: "All" },
  ...Object.values(LISTING_TYPE).map((value) => ({ value, label: LISTING_TYPE_LABEL[value] })),
];

const TOUR_POINTS = [
  { icon: "walk", text: "Walk from room to room, on a phone or a computer" },
  { icon: "ruler", text: "Measure walls to check that your furniture fits" },
  { icon: "floors", text: "Look at each floor on its own" },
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

export default function Home() {
  const [tab, setTab] = useState(ALL);
  const { page, all, retry } = useLatest(tab);
  usePageTitle(null);

  return (
    <main>
      {/* The photo and its tint lie behind the search, not around it: focus rings stay green */}
      <section className="relative isolate" aria-labelledby="home-title">
        <div className="absolute inset-0 -z-10 overflow-hidden bg-ink">
          {/* Carved windows in Patan, by Pawan Bhandari (docs/PHOTO-CREDITS.md) */}
          <picture>
            <source media="(min-width: 640px)" srcSet="/home/hero-wide.webp" />
            <img
              src="/home/hero-narrow.webp"
              alt=""
              fetchPriority="high"
              className="h-full w-full object-cover"
            />
          </picture>
          <div className="absolute inset-0 bg-ink/60" />
        </div>
        <div className="wrap py-8 sm:py-12">
          <h1
            id="home-title"
            className="font-display text-3xl font-medium tracking-tight text-white sm:text-4xl"
          >
            Homes for sale and rent in Nepal
          </h1>
          <p className="mt-2 mb-6 max-w-2xl text-lg text-white">
            Walk through a home in 3D first, then book a viewing.
          </p>
          <HomeSearch />
        </div>
      </section>

      <section className="wrap py-10 sm:py-12" aria-labelledby="latest-title">
        <div className="flex flex-wrap items-center justify-between gap-x-8">
          <h2 id="latest-title" className="text-2xl font-semibold">
            Latest homes
          </h2>
          <Link
            to={`${ROUTES.SEARCH}?${searchFiltersToQuery({ type: tab === ALL ? "" : tab })}`}
            className="link inline-flex h-11 items-center gap-1 rounded-md"
          >
            {page?.total ? `See all ${homes(page.total)}` : "See all homes"}
            <Icon name="chevronRight" className="h-5 w-5" />
          </Link>
        </div>
        <Tabs id="latest" label="Type of home" value={tab} onChange={setTab} items={TABS} />
        <div {...tabPanel("latest", tab)} className="mt-6">
          <LatestHomes page={page} onRetry={retry} />
        </div>
      </section>

      <section className="border-y border-border bg-surface" aria-labelledby="tour-title">
        <div className="wrap grid items-center gap-8 py-10 sm:py-12 lg:grid-cols-2 lg:gap-16">
          <TourPreview home={all?.items?.find((l) => l.title === TOUR_PICTURE_TITLE)} />
          <div>
            <h2 id="tour-title" className="text-2xl font-semibold">
              See the home before you visit
            </h2>
            <p className="mt-2 max-w-xl text-muted">
              A listing with a 3D tour can be viewed in full in your web browser. There is nothing
              to install.
            </p>
            <ul className="mt-6 space-y-4">
              {TOUR_POINTS.map((point) => (
                <li key={point.text} className="flex gap-3">
                  <Icon name={point.icon} className="h-6 w-6 text-primary" />
                  {point.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Districts />

      <section className="wrap" aria-labelledby="owners-title">
        <div className="card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <div>
              <h2 id="owners-title" className="text-2xl font-semibold">
                List your property
              </h2>
              <p className="mt-1 text-muted">Listing is free for owners.</p>
            </div>
            <Button to={ROUTES.SCAN_REQUEST}>List your property</Button>
          </div>
          <ol className="mt-6 grid gap-6 border-t border-border pt-6 md:grid-cols-3 md:gap-8">
            {OWNER_STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary">
                  {i + 1}
                </span>
                <div>
                  <h3 className="mt-1 font-semibold">{step.title}</h3>
                  <p className="mt-1 text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}

function LatestHomes({ page, onRetry }) {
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
            .slice(0, 8)
            .map((listing) => <ListingCard key={listing.id} listing={listing} />)
        : Array.from({ length: 8 }, (_, i) => <ListingCardSkeleton key={i} />)}
    </div>
  );
}

// A picture of a 3D tour. It opens that tour as soon as the home is known.
function TourPreview({ home }) {
  const picture = <TourPicture loading="lazy" />;
  if (!home) return picture;
  return (
    <div>
      {picture}
      <p className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="text-sm text-muted">Sample tour: {home.title}</span>
        <Link
          to={buildRoute(ROUTES.TOUR, { id: home.id })}
          className="link inline-flex h-11 items-center gap-2 rounded-md"
        >
          <Icon name="cube" className="h-5 w-5" /> Open this 3D tour
        </Link>
      </p>
    </div>
  );
}

function Districts() {
  const counts = useDistrictCounts();
  return (
    <section className="wrap py-10 sm:py-12" aria-labelledby="districts-title">
      <h2 id="districts-title" className="text-2xl font-semibold">
        Homes by district
      </h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {DISTRICTS.map((district) => (
          <li key={district}>
            <Link
              to={`${ROUTES.SEARCH}?district=${district}`}
              className="flex h-full flex-col rounded-card border border-border bg-surface p-4 transition-colors hover:border-control"
            >
              <span className="text-lg font-semibold">{district}</span>
              <span className="mt-1 text-sm text-muted">{DISTRICT_AREAS[district]}</span>
              <span className="mt-auto flex items-center justify-between gap-2 pt-4 font-medium text-primary">
                {/* Not known (still loading, or the count failed): the link works without it */}
                {typeof counts?.[district] === "number" ? homes(counts[district]) : "See homes"}
                <Icon name="chevronRight" className="h-5 w-5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
