// Screen:    Search
// URL:       ROUTES.SEARCH  ("/search")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 5 Search + Filters
// Job:       Filters + results as a list or on a Leaflet map. Calls LISTINGS.LIST.
//
// The filters people use most stand in a bar above the results, all of them in the drawer.
// Everything chosen lives in the URL (the filters of shared/search-filters.js, then sort=, page=
// and view=map), so a search can be shared as a link and survives a page refresh.
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  DISTRICTS,
  LIMITS,
  LISTING_SORT,
  LISTING_TYPE,
  SEARCH_FILTER_KEYS,
} from "@realestate/shared";
import Button from "../../components/Button.jsx";
import { Drawer } from "../../components/Dialog.jsx";
import { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import ListingCard, { ListingCardSkeleton } from "../../components/ListingCard.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import Pagination from "../../components/Pagination.jsx";
import SearchDock from "../../components/SearchDock.jsx";
import Segmented from "../../components/Segmented.jsx";
import TourNote from "../../components/TourNote.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { searchListings } from "../../services/listings.service.js";
import { activeFilters, describeSearch } from "../../utils/describeSearch.js";
import FilterPanel from "./FilterPanel.jsx";
import SaveSearchButton from "./SaveSearchButton.jsx";

// Only visitors who open the map fetch the map program
const ResultsMap = lazy(() => import("./ResultsMap.jsx"));

const SORT_OPTIONS = [
  { value: LISTING_SORT.NEWEST, label: "Newest first" },
  { value: LISTING_SORT.PRICE_LOW, label: "Lowest price" },
  { value: LISTING_SORT.PRICE_HIGH, label: "Highest price" },
  { value: LISTING_SORT.AREA_LARGE, label: "Largest area" },
];

const VIEWS = [
  { value: "list", label: "List", icon: "grid" },
  { value: "map", label: "Map", icon: "map" },
];

const EMPTY_RESULT = { items: [], page: 1, total: 0 };
const homes = (count) => `${count} ${count === 1 ? "home" : "homes"}`;

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false); // the drawer with every filter
  const [attempt, setAttempt] = useState(0); // "Try again" adds one
  const countRef = useRef(null);
  // loadedKey = which search the result/error belong to. While it differs from the
  // current one we are loading (worked out here, not set inside the effect).
  const [loaded, setLoaded] = useState({ loadedKey: null, result: EMPTY_RESULT, error: "" });

  // Read everything from the URL ("" = not set)
  const read = (key) => searchParams.get(key) ?? "";
  const filters = Object.fromEntries(SEARCH_FILTER_KEYS.map((key) => [key, read(key)]));
  const page = Math.max(1, Number(read("page")) || 1);
  const sort = SORT_OPTIONS.find((o) => o.value === read("sort"))?.value ?? LISTING_SORT.NEWEST;
  const view = read("view") === "map" ? "map" : "list";

  // The view is left out: switching between list and map needs no new results
  const searchKey = JSON.stringify([filters, sort, page, attempt]);
  const { result, error } = loaded;
  const loading = loaded.loadedKey !== searchKey;

  useEffect(() => {
    let cancelled = false;
    const keep = (value) => !cancelled && setLoaded({ loadedKey: searchKey, ...value });
    searchListings({ ...filters, sort, page })
      .then((data) => keep({ result: data, error: "" }))
      .catch((err) => keep({ result: EMPTY_RESULT, error: err.message }));
    return () => {
      cancelled = true;
    };
    // searchKey covers the filters, the order and the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey]);

  // Write new values into the URL ("" takes one out). Anything but a page change goes to page 1.
  function update(changes) {
    const next = new URLSearchParams(searchParams);
    next.delete("page");
    Object.entries(changes).forEach(([key, value]) => {
      if (value === "" || value === undefined || value === null) next.delete(key);
      else next.set(key, value);
    });
    setSearchParams(next);
  }

  function changeView(value) {
    update({ view: value === "map" ? value : "", page: read("page") });
    // From far down the list (the switch at the bottom of a phone) the map would open out of sight
    const count = countRef.current;
    if (count?.getBoundingClientRect().top < 0) count.scrollIntoView({ behavior: "instant" });
  }

  const clearFilters = () => update(Object.fromEntries(SEARCH_FILTER_KEYS.map((key) => [key, ""])));

  function goToPage(newPage) {
    update({ page: newPage > 1 ? String(newPage) : "" });
    window.scrollTo({ top: 0 });
    countRef.current?.focus({ preventScroll: true }); // so Tab goes on from the new results
  }

  const { title } = describeSearch(filters);
  const active = activeFilters(filters);
  const { understood } = result; // only when words were searched, or nothing was found
  const totalPages = Math.max(1, Math.ceil(result.total / LIMITS.PAGE_SIZE));

  usePageTitle(active.length > 0 ? title : "Explore homes");

  // The map has the width of the window, and on computers the title makes room for it
  const onMap = view === "map";
  const frame = onMap ? "mx-auto max-w-[120rem] px-2 sm:px-3 lg:px-4" : "wide";

  return (
    <main className={`pt-6 pb-16 ${onMap ? "lg:pt-0" : "lg:pt-10"}`}>
      <div className={frame}>
        <h1 className={`page-title ${onMap ? "max-lg:px-2 lg:sr-only" : ""}`}>
          {active.length > 0 ? title : "Homes in Nepal"}
        </h1>
        <div className={onMap ? "mt-6 lg:mt-3" : "mt-6 lg:mt-9"}>
          <SearchDock
            key={filters.q}
            value={filters}
            onChange={update}
            onSubmit={(q, more) => update({ q, ...more })}
            onAll={() => setFiltersOpen(true)}
            count={active.length}
          />
        </div>
      </div>

      <section aria-labelledby="results-title" className={frame}>
        <h2 id="results-title" className="sr-only">
          Results
        </h2>
        <div
          className={`flex flex-wrap items-center gap-x-4 gap-y-3 py-5 lg:py-6 ${onMap ? "max-lg:px-2" : ""}`}
        >
          <div
            ref={countRef}
            tabIndex={-1}
            role="status"
            className="text-lg font-semibold outline-none"
          >
            {loading ? (
              <>
                <Skeleton className="h-6 w-32" />
                <span className="sr-only">Loading homes</span>
              </>
            ) : (
              !error && countText(result.total, understood?.loose)
            )}
          </div>
          {active.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 max-lg:order-last max-lg:basis-full">
              <ul className="contents" aria-label="Active filters">
                {active.map((filter) => (
                  <li key={filter.label}>
                    <button
                      type="button"
                      onClick={() => update(filter.clear)}
                      aria-label={`Remove filter: ${filter.label}`}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-soft pr-2.5 pl-4 text-sm font-semibold text-primary transition-colors hover:bg-ink-soft hover:text-white max-lg:h-11"
                    >
                      {filter.label} <Icon name="x" className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={clearFilters}
                className="link h-10 rounded-md px-2 text-sm max-lg:h-11"
              >
                Clear all
              </button>
              <SaveSearchButton filters={filters} />
            </div>
          )}
          <div className="ml-auto flex items-center gap-2">
            <SortSelect
              value={sort}
              byWords={Boolean(filters.q)}
              onChange={(value) => update({ sort: value === LISTING_SORT.NEWEST ? "" : value })}
            />
            <ViewSwitch value={view} onChange={changeView} className="max-sm:hidden" />
          </div>
        </div>

        {!loading && !error && <Understood understood={understood} />}
        {!error && <TourNote homes={result.items} className="-mt-1 mb-6" />}

        <Results
          {...{ loading, error, view }}
          otherTypes={understood?.otherTypes}
          closest={result.closest}
          onType={(type) => update({ type })}
          items={result.items}
          onRetry={() => setAttempt((n) => n + 1)}
          onClear={active.length > 0 ? clearFilters : null}
        />

        {!loading && !error && totalPages > 1 && (
          <div className="mt-12">
            <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
          </div>
        )}
        {/* On phones at the bottom of the window, until the results end */}
        {!error && (loading || result.total > 0) && (
          <ViewSwitch
            value={view}
            onChange={changeView}
            className="sticky bottom-edge-4 z-30 mx-auto mt-6 w-56 bg-void! shadow-lift sm:hidden [&>[aria-pressed=false]]:text-white!"
          />
        )}
      </section>

      {filtersOpen && (
        <Drawer
          title="All filters"
          onClose={() => setFiltersOpen(false)}
          footer={
            <div className="flex gap-2">
              <Button variant="secondary" onClick={clearFilters} disabled={active.length === 0}>
                Clear all
              </Button>
              <Button type="submit" form="all-filters" className="flex-1">
                {loading || error ? "Show homes" : `Show ${homes(result.total)}`}
              </Button>
            </div>
          }
        >
          <FilterPanel
            id="all-filters"
            filters={filters}
            onChange={update}
            onDone={() => setFiltersOpen(false)}
          />
        </Drawer>
      )}
    </main>
  );
}

function ViewSwitch(props) {
  return <Segmented label="Show the results as" options={VIEWS} {...props} />;
}

// Its label stands beside the list, so this is not the Select from Input.jsx
// byWords: words were searched, so the usual order is by how well a home fits them
function SortSelect({ value, byWords, onChange }) {
  return (
    <label className="flex items-center gap-2">
      <span className="sr-only">Sort by</span>
      <span className="relative">
        <select
          name="sort"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 cursor-pointer appearance-none rounded-md bg-background pr-11 pl-4 font-semibold transition-colors hover:bg-subtle"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {byWords && option.value === LISTING_SORT.NEWEST ? "Best match" : option.label}
            </option>
          ))}
        </select>
        <Icon
          name="chevronDown"
          className="pointer-events-none absolute top-1/2 right-3 h-5 w-5 -translate-y-1/2 text-muted"
        />
      </span>
    </label>
  );
}

const countText = (total, loose) =>
  loose ? `${homes(total)} ${total === 1 ? "comes" : "come"} close` : `${homes(total)} found`;

const properName = (word) => DISTRICTS.find((name) => name.toLowerCase() === word) ?? word;

// What the search made of the words, when that is not what was typed
function Understood({ understood }) {
  const { corrected = [], loose = false } = understood ?? {};
  if (corrected.length === 0 && !loose) return null;
  return (
    <p className="-mt-1 mb-6 flex items-center gap-2 text-lg text-muted">
      <Icon name="info" className="h-5 w-5 shrink-0" />
      <span>
        {corrected.length > 0 &&
          `We read ${corrected.map(({ from, to }) => `“${from}” as “${properName(to)}”`).join(" and ")}. `}
        {loose && "No home matches your entire search. These are the closest matches."}
      </span>
    </p>
  );
}

const TYPE_COUNT = {
  [LISTING_TYPE.SALE]: (n) => `${homes(n)} for sale`,
  [LISTING_TYPE.RENT]: (n) => `${homes(n)} for rent`,
  [LISTING_TYPE.SHORT_STAY]: (n) => `${n} ${n === 1 ? "short stay" : "short stays"}`,
};

// Nothing fits: say so in a few lines, then show the homes that come closest
function NothingFound({ otherTypes, closest, onType, onClear }) {
  const elsewhere = otherTypes.length > 0;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-hero bg-surface p-5 shadow-soft ring-1 ring-ink/5 sm:p-7">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-primary text-on-ink max-sm:hidden">
          <Icon name="search" className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1 basis-72">
          <p className="text-xl font-semibold tracking-tight">
            {elsewhere
              ? "No homes of this type"
              : onClear
                ? "No homes match this search yet"
                : "No homes at the moment"}
          </p>
          <p className="mt-1 text-muted">
            {elsewhere
              ? "This search has results for other types of homes."
              : onClear
                ? "Save this search and we will notify you when a match is added, or explore the homes below."
                : "Please check again later."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {otherTypes.map(({ type, total }) => (
            <Button key={type} onClick={() => onType(type)}>
              {TYPE_COUNT[type](total)}
            </Button>
          ))}
          {onClear && (
            <Button variant="secondary" onClick={onClear}>
              Clear all filters
            </Button>
          )}
        </div>
      </div>
      {closest?.items.length > 0 && (
        <section aria-labelledby="closest-title" className="mt-10">
          <h2 id="closest-title" className="text-title-sm font-semibold tracking-tight">
            {closest.related ? "Closest matches" : "More homes on Aawas"}
          </h2>
          <TourNote homes={closest.items} className="mt-2" />
          <div className={`mt-6 ${GRID}`}>
            {closest.items.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

const GRID = "grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:gap-x-6 lg:gap-y-12 xl:grid-cols-3";

function Results({
  loading,
  error,
  items,
  view,
  otherTypes = [],
  closest,
  onType,
  onRetry,
  onClear,
}) {
  if (error) {
    return (
      <ErrorState
        title="The homes could not be loaded"
        text={error}
        onRetry={onRetry}
        action={
          onClear && (
            <Button variant="secondary" onClick={onClear}>
              Clear all filters
            </Button>
          )
        }
      />
    );
  }
  if (!loading && items.length === 0) {
    return <NothingFound {...{ otherTypes, closest, onType, onClear }} />;
  }
  if (view === "map") {
    return (
      <Suspense fallback={<Skeleton className="h-[70svh] min-h-96 rounded-hero" />}>
        <ResultsMap listings={items} loading={loading} />
      </Suspense>
    );
  }
  return (
    <div className={GRID} aria-busy={loading}>
      {loading
        ? Array.from({ length: 6 }, (_, i) => <ListingCardSkeleton key={i} />)
        : items.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
    </div>
  );
}
