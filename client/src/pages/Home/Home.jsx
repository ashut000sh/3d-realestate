// Screen:    Home
// URL:       ROUTES.HOME  ("/home")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 4 Home
// Job:       Property search, the newest homes, those a visitor saw last, a room to look around in, a house that comes apart,
//            districts, listing a home.
//
// The house is the first screen (Cover.jsx). Every home and every number shown comes from the API.
import { useEffect, useState } from "react";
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
import { mediaUrl } from "../../utils/mediaUrl.js";
import Cover from "./Cover.jsx";
import Districts from "./Districts.jsx";
import HouseApart from "./HouseApart.jsx";
import LookInside from "./LookInside.jsx";
import Owners from "./Owners.jsx";
import RecentHomes from "./RecentHomes.jsx";
import { SHOWN_HOME } from "./shownHome.js";

const ALL = "all";
const TABS = [
  { value: ALL, label: "All" },
  ...Object.values(LISTING_TYPE).map((value) => ({ value, label: LISTING_TYPE_LABEL[value] })),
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

// Live homes in each district and the photo of the newest one: { Kathmandu: { total, photo } }
// (null until counted)
function useDistricts() {
  const [known, setKnown] = useState(null);
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      DISTRICTS.map((district) =>
        searchListings({ district, page: 1 })
          .then(({ total, items }) => ({
            total,
            photo: mediaUrl(
              items.find((item) => item.coverImageUrl && item.title !== SHOWN_HOME)?.coverImageUrl,
            ),
          }))
          .catch(() => null),
      ),
    ).then((all) => {
      if (!cancelled) setKnown(Object.fromEntries(DISTRICTS.map((d, i) => [d, all[i]])));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return known;
}

// Under "All" the two largest homes with a tour come first, in wide pictures
function arrange(items, tab) {
  if (tab !== ALL) return items;
  const large = items
    .filter((home) => home.hasTour && home.title !== SHOWN_HOME)
    .sort((a, b) => b.areaSqft - a.areaSqft)
    .slice(0, 2);
  return [...large, ...items.filter((home) => !large.includes(home))];
}

export default function Home() {
  const [tab, setTab] = useState(ALL);
  const { page, all, retry } = useLatest(tab);
  const districts = useDistricts();
  usePageTitle(null);
  const shown = all?.items?.find((item) => item.title === SHOWN_HOME);
  const query = searchFiltersToQuery({ type: tab === ALL ? "" : tab });

  return (
    <main className="inside pb-3">
      <Cover homes={all?.total} districts={districts} />
      <section className="after-cover" aria-labelledby="latest-title">
        <div className="wide">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <h2 id="latest-title" className="poster-2">
              Popular homes
            </h2>
            <Tabs id="latest" label="Type of home" value={tab} onChange={setTab} items={TABS} />
          </div>
          <div {...tabPanel("latest", tab)} className="mt-10">
            <LatestHomes page={page} tab={tab} onRetry={retry} />
          </div>
          {!page?.error && page?.total !== 0 && (
            <div className="mt-12 flex justify-center">
              <Button to={`${ROUTES.SEARCH}?${query}`} variant="primary" size="lg">
                {page?.total ? `See all ${page.total} homes` : "See all homes"}
                <Icon name="arrowRight" className="h-5 w-5" />
              </Button>
            </div>
          )}
        </div>
      </section>

      <RecentHomes />
      <LookInside home={shown} />
      <HouseApart home={shown} />
      <Districts known={districts} />
      <Owners />
    </main>
  );
}

// Two wide pictures, then a row of four. Phones: one row to swipe.
function LatestHomes({ page, tab, onRetry }) {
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
  const place = (i) => (i < 2 ? "lg:col-span-2" : "");
  return (
    <div
      className="swipe-row gap-x-4 gap-y-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-6"
      aria-busy={!page}
    >
      {page
        ? arrange(page.items, tab)
            .slice(0, 6)
            .map((listing, i) => (
              <div key={listing.id} className={`reveal ${place(i)}`}>
                <ListingCard listing={listing} large={i < 2} tall />
              </div>
            ))
        : Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={place(i)}>
              <ListingCardSkeleton large={i < 2} tall />
            </div>
          ))}
    </div>
  );
}
