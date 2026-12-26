// Screen:    Compare
// URL:       ROUTES.COMPARE  ("/compare")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 8 Compare
// Job:       Side-by-side table of up to 3 properties chosen with "Add to compare".
import { useEffect, useState } from "react";
import { LIMITS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import EmptyState, { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import Notice from "../../components/Notice.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { compareListings } from "../../services/listings.service.js";
import CompareTable from "./CompareTable.jsx";
import { getCompareIds, onCompareChange, removeFromCompare } from "./compareStore.js";

export default function Compare() {
  usePageTitle("Compare homes");
  const toast = useToast();
  const [ids, setIds] = useState(getCompareIds);
  const [attempt, setAttempt] = useState(0); // "Try again" adds one
  // loadedKey = which ids the data/error belong to (worked out below, not set inside the effect)
  const [loaded, setLoaded] = useState({ loadedKey: null, homes: [], error: "" });
  const [someGone, setSomeGone] = useState(false); // a chosen home is no longer listed

  // Follow changes made on other pages or tabs
  useEffect(() => onCompareChange(() => setIds(getCompareIds())), []);

  const key = `${ids.join(",")}#${attempt}`;
  const isFresh = loaded.loadedKey === key;
  // Only show chosen homes. After "Remove" the rest are already here, so nothing has to load.
  const homes = loaded.homes.filter((home) => ids.includes(home.id));
  const error = isFresh ? loaded.error : "";
  const loading = !isFresh && ids.some((id) => !homes.some((home) => home.id === id));

  useEffect(() => {
    if (ids.length === 0) return undefined;
    let cancelled = false;
    compareListings(ids)
      .then((items) => {
        if (cancelled) return;
        setLoaded({ loadedKey: key, homes: items, error: "" });
        // Homes that are no longer live come back missing: drop them from the list
        const missing = ids.filter((id) => !items.some((item) => item.id === id));
        if (missing.length > 0) {
          missing.forEach(removeFromCompare);
          setSomeGone(true);
        }
      })
      .catch(
        (err) =>
          !cancelled && setLoaded((prev) => ({ ...prev, loadedKey: key, error: err.message })),
      );
    return () => {
      cancelled = true;
    };
    // key covers the ids array
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  function handleRemove(home) {
    removeFromCompare(home.id);
    toast(`${home.title} removed from the comparison.`);
  }

  return (
    <main className="page">
      <PageHeader
        title="Compare homes"
        text={`See up to ${LIMITS.MAX_COMPARE} homes side by side.`}
      />
      {someGone && (
        <Notice tone="warning" className="mb-6">
          A home you had chosen is no longer listed, so it is not shown here.
        </Notice>
      )}
      {error && (
        <ErrorState
          title="The comparison could not be loaded"
          text={error}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      )}
      {!error && loading && (
        <div role="status">
          <span className="sr-only">Loading the comparison</span>
          <div className="grid grid-cols-2 gap-8 md:grid-cols-3 md:pl-32 lg:pl-44">
            <Skeleton className="aspect-3/2" />
            <Skeleton className="aspect-3/2" />
          </div>
          <Skeleton className="mt-12 h-96" />
        </div>
      )}
      {!error && !loading && homes.length === 0 && (
        <EmptyState
          icon="compare"
          title="You have not chosen a home yet"
          text="Open a home and press “Add to compare”."
          action={<Button to={ROUTES.SEARCH}>Explore homes</Button>}
        />
      )}
      {!error && !loading && homes.length > 0 && (
        <>
          <CompareTable homes={homes} onRemove={handleRemove} />
          {/* On computers, and with only one home, the free place in the table does this */}
          {homes.length === 2 && (
            <Button to={ROUTES.SEARCH} variant="secondary" className="mt-4 w-full md:hidden">
              <Icon name="plus" /> Add another home
            </Button>
          )}
        </>
      )}
    </main>
  );
}
