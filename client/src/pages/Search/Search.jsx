// Screen:    Search
// URL:       ROUTES.SEARCH  ("/search")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 5 Search + Filters
// Job:       Filters + results as a list or on a Leaflet map. Calls LISTINGS.LIST.
//
// Everything chosen lives in the URL (the filters of shared/search-filters.js, then sort=, page=
// and view=map), so a search can be shared as a link and survives a page refresh.
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LIMITS, LISTING_SORT, SEARCH_FILTER_KEYS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import { Drawer } from "../../components/Dialog.jsx";
import EmptyState, { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import ListingCard, { ListingCardSkeleton } from "../../components/ListingCard.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import Pagination from "../../components/Pagination.jsx";
import Segmented from "../../components/Segmented.jsx";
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
  const [filtersOpen, setFiltersOpen] = useState(false); // the drawer on phones and tablets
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

  const clearFilters = () => update(Object.fromEntries(SEARCH_FILTER_KEYS.map((key) => [key, ""])));

  function goToPage(newPage) {
    update({ page: newPage > 1 ? String(newPage) : "" });
    window.scrollTo({ top: 0 });
    countRef.current?.focus({ preventScroll: true }); // so Tab goes on from the new results
  }

  const { title } = describeSearch(filters);
  const active = activeFilters(filters);
  const totalPages = Math.max(1, Math.ceil(result.total / LIMITS.PAGE_SIZE));

  usePageTitle(active.length > 0 ? title : "Explore homes");

  const filterPanel = <FilterPanel filters={filters} onChange={update} />;

  return (
    <main className="page">
      <h1 className="page-title">{active.length > 0 ? title : "Homes in Nepal"}</h1>

      {/* Beside the map there is no room for the filters: there they open in the drawer */}
      <div
        className={`mt-8 grid gap-8 lg:mt-12 ${view === "map" ? "" : "lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-x-12"}`}
      >
        {view === "list" && (
          // The small side space keeps the focus rings from being cut off by the scrolling box
          <aside
            aria-label="Filters"
            className="-mx-1 self-start px-1 max-lg:hidden lg:sticky lg:top-under-header lg:max-h-[calc(100dvh-var(--spacing-under-header)-1.5rem)] lg:overflow-y-auto"
          >
            <h2 className="mb-4 flex h-12 items-center text-lg font-semibold">Filters</h2>
            <div className="border-t border-border pt-6">{filterPanel}</div>
          </aside>
        )}

        <section aria-labelledby="results-title" className="min-w-0">
          <h2 id="results-title" className="sr-only">
            Results
          </h2>
          {/* Phones: filters and order, then the count and the view. Laptops: all in one row. */}
          <div className="grid grid-cols-2 items-center gap-x-2 gap-y-4 lg:flex lg:gap-4">
            <Button
              variant="secondary"
              onClick={() => setFiltersOpen(true)}
              className={view === "list" ? "lg:hidden" : "lg:order-1"}
            >
              <Icon name="filter" /> Filters
              {active.length > 0 && <span className="tabular-nums">({active.length})</span>}
            </Button>
            <SortSelect
              value={sort}
              onChange={(value) => update({ sort: value === LISTING_SORT.NEWEST ? "" : value })}
            />
            <div
              ref={countRef}
              tabIndex={-1}
              role="status"
              className="font-medium outline-none lg:order-first lg:mr-auto"
            >
              {loading ? (
                <>
                  <Skeleton className="h-5 w-28" />
                  <span className="sr-only">Loading homes</span>
                </>
              ) : (
                !error && `${homes(result.total)} found`
              )}
            </div>
            <Segmented
              label="Show the results as"
              value={view}
              onChange={(value) =>
                update({ view: value === "map" ? value : "", page: read("page") })
              }
              options={VIEWS}
              className="justify-self-end lg:order-2"
            />
          </div>

          {active.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <ul className="contents" aria-label="Active filters">
                {active.map((filter) => (
                  <li key={filter.label}>
                    <button
                      type="button"
                      onClick={() => update(filter.clear)}
                      aria-label={`Remove filter: ${filter.label}`}
                      className="inline-flex h-9 items-center gap-1 rounded-md bg-primary-soft pr-2 pl-3 text-sm font-medium text-primary transition-colors hover:bg-subtle max-lg:h-11"
                    >
                      {filter.label} <Icon name="x" className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={clearFilters}
                className="link h-9 rounded-md px-2 text-sm max-lg:h-11"
              >
                Clear all
              </button>
              <div className="sm:ml-auto">
                <SaveSearchButton filters={filters} />
              </div>
            </div>
          )}

          <div className="mt-6 border-border lg:mt-4 lg:border-t lg:pt-6">
            <Results
              {...{ loading, error, view }}
              items={result.items}
              onRetry={() => setAttempt((n) => n + 1)}
              onClear={active.length > 0 ? clearFilters : null}
            />
          </div>

          {!loading && !error && totalPages > 1 && (
            <div className="mt-16">
              <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
            </div>
          )}
        </section>
      </div>

      {filtersOpen && (
        <Drawer
          title="Filters"
          onClose={() => setFiltersOpen(false)}
          footer={
            <div className="flex gap-2">
              <Button variant="secondary" onClick={clearFilters} disabled={active.length === 0}>
                Clear all
              </Button>
              <Button onClick={() => setFiltersOpen(false)} className="flex-1">
                {loading || error ? "Show homes" : `Show ${homes(result.total)}`}
              </Button>
            </div>
          }
        >
          {filterPanel}
        </Drawer>
      )}
    </main>
  );
}

// Its label stands beside the list, so this is not the Select from Input.jsx
function SortSelect({ value, onChange }) {
  return (
    <label className="flex items-center gap-2">
      <span className="text-sm whitespace-nowrap text-muted max-lg:sr-only">Sort by</span>
      <span className="relative flex-1">
        <select
          name="sort"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="field appearance-none pr-10"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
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

function Results({ loading, error, items, view, onRetry, onClear }) {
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
    return (
      <EmptyState
        icon="search"
        title="No homes match these filters"
        text="Try a wider price range, another district or fewer words in the search box."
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
  if (view === "map") {
    return (
      <Suspense fallback={<Skeleton className="h-[60vh] min-h-96" />}>
        <ResultsMap listings={items} loading={loading} />
      </Suspense>
    );
  }
  return (
    <div
      className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:gap-x-8 lg:gap-y-16"
      aria-busy={loading}
    >
      {loading
        ? Array.from({ length: 6 }, (_, i) => <ListingCardSkeleton key={i} />)
        : items.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
    </div>
  );
}
